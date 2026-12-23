package com.project.casino.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Properties;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.logging.Logger;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import javax.sql.DataSource;

import org.mindrot.jbcrypt.BCrypt;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import jakarta.mail.Authenticator;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.PasswordAuthentication;
import jakarta.mail.Session;
import jakarta.mail.Transport;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;

@Service
public class AccountRecoveryService implements DisposableBean {
    private static final Logger LOG = Logger.getLogger(AccountRecoveryService.class.getName());
    private static final long MINUTE = 60_000L;
    private static final String INVALID = "인증번호가 올바르지 않거나 만료됐어요. 다시 요청해 주세요.";

    private final JdbcTemplate jdbc;
    private final TransactionTemplate transactions;
    private final SecureRandom random = new SecureRandom();
    private final ThreadPoolExecutor mailQueue = new ThreadPoolExecutor(
            1, 1, 0, TimeUnit.SECONDS, new ArrayBlockingQueue<>(32));
    private final Map<String, Integer> requestsByIp = new HashMap<>();
    private long ipWindow;

    public AccountRecoveryService(DataSource dataSource, PlatformTransactionManager transactionManager) {
        jdbc = new JdbcTemplate(dataSource);
        transactions = new TransactionTemplate(transactionManager);
    }

    public void sendCode(String rawEmail, String purpose, String ip) {
        String email = validateEmail(rawEmail);
        validatePurpose(purpose);
        String sender = System.getenv("CASHNO_SMTP_EMAIL");
        String configuredPassword = System.getenv("CASHNO_SMTP_APP_PASSWORD");
        String appPassword = configuredPassword == null ? "" : configuredPassword.replace(" ", "").strip();
        codeKey();
        if (sender == null || sender.isBlank() || appPassword.isBlank()) {
            throw unavailable();
        }
        String senderEmail = sender.strip();
        limitRequests(ip);

        try {
            mailQueue.execute(() -> {
                try {
                    Outgoing outgoing = transactions.execute(tx -> issueCode(email, purpose));
                    if (outgoing != null) sendMail(senderEmail, appPassword, outgoing);
                } catch (Exception e) {
                    // Log the error type without addresses, codes or credentials.
                    LOG.warning("Account recovery mail job failed: " + e.getClass().getSimpleName());
                }
            });
        } catch (RejectedExecutionException e) {
            throw unavailable();
        }
    }

    public Map<String, String> verifyCode(String rawEmail, String purpose, String rawCode, String ip) {
        String email = validateEmail(rawEmail);
        validatePurpose(purpose);
        limitRequests(ip);
        String code = rawCode == null ? "" : rawCode.strip();
        if (!code.matches("[0-9]{8}")) throw new IllegalArgumentException(INVALID);

        Map<String, String> result = transactions.execute(tx -> {
            Account account = lockAccount(email);
            if (account == null) return null;
            Challenge challenge = getChallenge(account.id);
            long now = System.currentTimeMillis();
            if (challenge == null || !purpose.equals(challenge.purpose) || challenge.codeHash == null
                    || challenge.codeExpires <= now || challenge.attempts >= 5) return null;

            byte[] supplied = digest("code", account.id, purpose, challenge.codeExpires, code);
            if (!MessageDigest.isEqual(challenge.codeHash, supplied)) {
                jdbc.update("UPDATE account_recovery SET failed_attempts = failed_attempts + 1 WHERE user_id = ?",
                        account.id);
                return null;
            }

            if ("FIND_ID".equals(purpose)) {
                clearSecrets(account.id);
                return Map.of("loginName", account.loginName == null ? "" : account.loginName);
            }

            byte[] entropy = new byte[32];
            random.nextBytes(entropy);
            String ticket = Base64.getUrlEncoder().withoutPadding().encodeToString(entropy);
            long expires = now + 5 * MINUTE;
            jdbc.update("UPDATE account_recovery SET code_hash = NULL, ticket_hash = ?, ticket_expires_ms = ?"
                    + " WHERE user_id = ?", digest("ticket", account.id, purpose, expires, ticket), expires, account.id);
            return Map.of("resetTicket", ticket);
        });

        if (result == null) throw new IllegalArgumentException(INVALID);
        return result;
    }

    public void resetPassword(String rawEmail, String ticket, String password, String ip) {
        String email = validateEmail(rawEmail);
        limitRequests(ip);
        if (ticket == null || !ticket.matches("[A-Za-z0-9_-]{43}")) throw invalidTicket();
        if (password == null || password.isBlank() || password.length() < 6
                || password.getBytes(StandardCharsets.UTF_8).length > 72 || password.indexOf(0) >= 0) {
            throw new IllegalArgumentException("새 비밀번호는 6자 이상, UTF-8 기준 72바이트 이하로 입력해 주세요.");
        }

        Boolean changed = transactions.execute(tx -> {
            Account account = lockAccount(email);
            if (account == null) return false;
            Challenge challenge = getChallenge(account.id);
            if (challenge == null || !"RESET_PASSWORD".equals(challenge.purpose)
                    || challenge.ticketHash == null || challenge.ticketExpires <= System.currentTimeMillis()) return false;

            byte[] supplied = digest("ticket", account.id, challenge.purpose, challenge.ticketExpires, ticket);
            if (!MessageDigest.isEqual(challenge.ticketHash, supplied)) return false;

            jdbc.update("UPDATE users SET password_hash = ?, credential_version = credential_version + 1"
                    + " WHERE user_id = ?", BCrypt.hashpw(password, BCrypt.gensalt()), account.id);
            clearSecrets(account.id);
            return true;
        });
        if (!Boolean.TRUE.equals(changed)) throw invalidTicket();
    }

    public boolean hasCurrentCredentials(long userId, Object sessionVersion) {
        List<Long> versions = jdbc.queryForList(
                "SELECT credential_version FROM users WHERE user_id = ? AND status = 'ACTIVE'", Long.class, userId);
        // Sessions made before this change use version zero.
        long version = sessionVersion instanceof Long ? (Long) sessionVersion : 0L;
        return !versions.isEmpty() && versions.get(0) == version;
    }

    private Outgoing issueCode(String email, String purpose) {
        Account account = lockAccount(email);
        if (account == null) return null;
        long now = System.currentTimeMillis();
        Challenge previous = getChallenge(account.id);
        long window = now;
        int sent = 0;
        if (previous != null) {
            if (now - previous.lastSent < MINUTE) return null;
            if (now - previous.windowStart < 30 * MINUTE) {
                window = previous.windowStart;
                sent = previous.sent;
            }
        }
        if (sent >= 3) return null;

        String code = String.format(Locale.ROOT, "%08d", random.nextInt(100_000_000));
        long expires = now + 10 * MINUTE;
        byte[] hash = digest("code", account.id, purpose, expires, code);
        if (previous == null) {
            jdbc.update("INSERT INTO account_recovery"
                    + " (user_id, purpose, code_hash, code_expires_ms, last_sent_ms, window_start_ms, sent_count)"
                    + " VALUES (?, ?, ?, ?, ?, ?, ?)", account.id, purpose, hash, expires, now, window, sent + 1);
        } else {
            jdbc.update("UPDATE account_recovery SET purpose = ?, code_hash = ?, code_expires_ms = ?,"
                    + " last_sent_ms = ?, window_start_ms = ?, sent_count = ?, failed_attempts = 0,"
                    + " ticket_hash = NULL, ticket_expires_ms = 0 WHERE user_id = ?",
                    purpose, hash, expires, now, window, sent + 1, account.id);
        }
        return new Outgoing(account.email, code, purpose);
    }

    private Account lockAccount(String email) {
        List<Account> accounts = jdbc.query(
                "SELECT user_id, email, login_name FROM users WHERE email = ? AND status = 'ACTIVE' FOR UPDATE",
                (row, index) -> new Account(row.getLong("user_id"), row.getString("email"), row.getString("login_name")),
                email);
        return accounts.isEmpty() ? null : accounts.get(0);
    }

    private Challenge getChallenge(long userId) {
        List<Challenge> rows = jdbc.query(
                "SELECT purpose, code_hash, code_expires_ms, failed_attempts, ticket_hash, ticket_expires_ms,"
                    + " last_sent_ms, window_start_ms, sent_count FROM account_recovery WHERE user_id = ? FOR UPDATE",
                (row, index) -> new Challenge(row.getString("purpose"), row.getBytes("code_hash"),
                        row.getLong("code_expires_ms"), row.getInt("failed_attempts"), row.getBytes("ticket_hash"),
                        row.getLong("ticket_expires_ms"), row.getLong("last_sent_ms"),
                        row.getLong("window_start_ms"), row.getInt("sent_count")),
                userId);
        return rows.isEmpty() ? null : rows.get(0);
    }

    private void clearSecrets(long userId) {
        jdbc.update("UPDATE account_recovery SET code_hash = NULL, code_expires_ms = 0,"
                + " ticket_hash = NULL, ticket_expires_ms = 0 WHERE user_id = ?", userId);
    }

    private void sendMail(String sender, String appPassword, Outgoing outgoing) throws MessagingException {
        Properties smtp = new Properties();
        smtp.setProperty("mail.smtp.host", "smtp.gmail.com");
        smtp.setProperty("mail.smtp.port", "587");
        smtp.setProperty("mail.smtp.auth", "true");
        smtp.setProperty("mail.smtp.starttls.enable", "true");
        smtp.setProperty("mail.smtp.starttls.required", "true");
        smtp.setProperty("mail.smtp.ssl.checkserveridentity", "true");
        smtp.setProperty("mail.smtp.connectiontimeout", "5000");
        smtp.setProperty("mail.smtp.timeout", "10000");
        smtp.setProperty("mail.smtp.writetimeout", "10000");

        Session mailSession = Session.getInstance(smtp, new Authenticator() {
            @Override
            protected PasswordAuthentication getPasswordAuthentication() {
                return new PasswordAuthentication(sender, appPassword);
            }
        });

        String subject = "FIND_ID".equals(outgoing.purpose) ? "CASH-NO 아이디 찾기" : "CASH-NO 비밀번호 재설정";
        String text = subject + " 인증번호는 " + outgoing.code + "입니다. 10분 안에 게임 화면에 입력해 주세요.";
        MimeMessage message = new MimeMessage(mailSession);
        message.setFrom(new InternetAddress(sender, true));
        message.setRecipient(Message.RecipientType.TO, new InternetAddress(outgoing.email, true));
        message.setSubject(subject, StandardCharsets.UTF_8.name());
        message.setText(text, StandardCharsets.UTF_8.name());
        Transport.send(message);
    }

    private byte[] digest(String kind, long userId, String purpose, long expires, String value) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(codeKey(), "HmacSHA256"));
            String data = kind + ":" + userId + ":" + purpose + ":" + expires + ":" + value;
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (java.security.GeneralSecurityException e) {
            throw new IllegalStateException("Could not initialize recovery code protection", e);
        }
    }

    private byte[] codeKey() {
        String value = System.getenv("CASHNO_RECOVERY_KEY");
        if (value == null) throw unavailable();
        try {
            byte[] decoded = Base64.getDecoder().decode(value);
            if (decoded.length == 32) return decoded;
        } catch (IllegalArgumentException e) {
            throw unavailable();
        }
        throw unavailable();
    }

    private String validateEmail(String rawEmail) {
        String value = rawEmail == null ? "" : rawEmail.strip();
        if (value.length() > 100 || !value.matches("[^@\\s]+@[^@\\s]+")) {
            throw new IllegalArgumentException("가입 이메일을 확인해 주세요.");
        }
        return value;
    }

    private void validatePurpose(String purpose) {
        if (!"FIND_ID".equals(purpose) && !"RESET_PASSWORD".equals(purpose)) {
            throw new IllegalArgumentException("계정 찾기 메뉴를 다시 선택해 주세요.");
        }
    }

    private synchronized void limitRequests(String ip) {
        long currentWindow = System.currentTimeMillis() / (10 * MINUTE);
        if (ipWindow != currentWindow) {
            requestsByIp.clear();
            ipWindow = currentWindow;
        }
        int count = requestsByIp.getOrDefault(ip, 0);
        if (count >= 60 || (count == 0 && requestsByIp.size() >= 4096)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.TOO_MANY_REQUESTS);
        }
        requestsByIp.put(ip, count + 1);
    }

    private RuntimeException unavailable() {
        return new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE);
    }

    private IllegalArgumentException invalidTicket() {
        return new IllegalArgumentException("재설정 시간이 지났거나 이미 사용했어요. 인증번호를 다시 요청해 주세요.");
    }

    @Override
    public void destroy() {
        mailQueue.shutdownNow();
    }

    private static final class Account {
        final long id;
        final String email;
        final String loginName;

        Account(long id, String email, String loginName) {
            this.id = id;
            this.email = email;
            this.loginName = loginName;
        }
    }

    private static final class Outgoing {
        final String email;
        final String code;
        final String purpose;

        Outgoing(String email, String code, String purpose) {
            this.email = email;
            this.code = code;
            this.purpose = purpose;
        }
    }

    private static final class Challenge {
        final String purpose;
        final byte[] codeHash;
        final long codeExpires;
        final int attempts;
        final byte[] ticketHash;
        final long ticketExpires;
        final long lastSent;
        final long windowStart;
        final int sent;

        Challenge(String purpose, byte[] codeHash, long codeExpires, int attempts, byte[] ticketHash,
                long ticketExpires, long lastSent, long windowStart, int sent) {
            this.purpose = purpose;
            this.codeHash = codeHash;
            this.codeExpires = codeExpires;
            this.attempts = attempts;
            this.ticketHash = ticketHash;
            this.ticketExpires = ticketExpires;
            this.lastSent = lastSent;
            this.windowStart = windowStart;
            this.sent = sent;
        }
    }
}
