package com.project.casino.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.util.Locale;
import java.util.regex.Pattern;

import org.mindrot.jbcrypt.BCrypt;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.casino.dto.UserDto;
import com.project.casino.mapper.UserMapper;

@Service
public class AuthService {

    private static final int ADULT_AGE_LIMIT = 19;

    @Autowired
    private UserMapper userMapper;

    private static final int MIN_PASSWORD_LENGTH = 6;
    private static final Pattern LOGIN_NAME_PATTERN = Pattern.compile("[A-Za-z0-9_]{4,20}");

    private String normalizeLoginName(String loginName) {
        String candidate = loginName == null ? "" : loginName.trim();
        if (!LOGIN_NAME_PATTERN.matcher(candidate).matches()) {
            throw new IllegalArgumentException("아이디는 영문, 숫자, 밑줄로 4~20자 입력해 주세요.");
        }
        return candidate.toLowerCase(Locale.ROOT);
    }

    public boolean isLoginNameAvailable(String loginName) {
        return userMapper.countByLoginName(normalizeLoginName(loginName)) == 0;
    }

    public boolean isEmailAvailable(String email) {
        return !isBlank(email) && userMapper.countByEmail(email.trim()) == 0;
    }

    public int getMinimumPasswordLength() {
        return MIN_PASSWORD_LENGTH;
    }

    public boolean isNicknameAvailable(String nickname) {
        if (nickname == null) return false;
        String candidate = nickname.trim();
        return !candidate.isEmpty() && candidate.length() <= 30
                && userMapper.countByNickname(candidate) == 0;
    }
    @Transactional
    public UserDto register(UserDto req) {
        validateRegisterInput(req);
        String loginName = normalizeLoginName(req.getLoginName());
        if (userMapper.countByLoginName(loginName) > 0) {
            throw new IllegalArgumentException("이미 사용 중인 아이디예요.");
        }
        LocalDate verifiedBirthDate = requireAdultBirthDate(req.getBirthDate());

        String email = req.getEmail().trim();
        String nickname = req.getNickname().trim();

        if (userMapper.countByEmail(email) > 0) {
            throw new IllegalArgumentException("�̹� ��� ���� �̸����Դϴ�.");
        }
        if (userMapper.countByNickname(nickname) > 0) {
            throw new IllegalArgumentException("�̹� ��� ���� �г����Դϴ�.");
        }

        req.setEmail(email);
        req.setLoginName(loginName);
        req.setNickname(nickname);
        req.setBirthDate(verifiedBirthDate);
        req.setAdultVerified(Boolean.TRUE);
        req.setAdultVerifiedAt(LocalDateTime.now());
        req.setPasswordHash(BCrypt.hashpw(req.getPassword(), BCrypt.gensalt()));

        try {
            userMapper.insertUser(req);
        } catch (DuplicateKeyException e) {
            throw new IllegalArgumentException("이미 사용 중인 아이디, 이메일 또는 닉네임이 있어요.", e);
        }
        return userMapper.findById(req.getUserId());
    }

    @Transactional
    public UserDto login(String email, String loginName, String rawPassword) {
        if ((isBlank(email) && isBlank(loginName)) || isBlank(rawPassword)) {
            throw new IllegalArgumentException("아이디 또는 이메일과 비밀번호를 입력해 주세요.");
        }

        UserDto user = null;
        if (isBlank(loginName)) {
            user = userMapper.findByEmail(email.trim());
        } else if (LOGIN_NAME_PATTERN.matcher(loginName.trim()).matches()) {
            user = userMapper.findByLoginName(normalizeLoginName(loginName));
        }

        if (user == null || !BCrypt.checkpw(rawPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("아이디, 이메일 또는 비밀번호가 올바르지 않습니다.");
        }
        if (!"ACTIVE".equals(user.getStatus())) {
            throw new IllegalArgumentException("�̿��� ���ѵǾ��ų� Ż���� �����Դϴ�.");
        }
        if (!Boolean.TRUE.equals(user.getAdultVerified())) {
            throw new IllegalArgumentException("���������� �ʿ��� �����Դϴ�. ���������� ���� �Ϸ��� �ּ���.");
        }

        userMapper.updateLastLogin(user.getUserId());
        UserDto profile = userMapper.findById(user.getUserId());
        profile.setCredentialVersion(user.getCredentialVersion());
        return profile;
    }

    @Transactional
    public UserDto verifyAdultByCredentials(String email, String rawPassword, LocalDate birthDate) {
        if (isBlank(email) || isBlank(rawPassword)) {
            throw new IllegalArgumentException("�̸��ϰ� ��й�ȣ�� ��� �Է��� �ּ���.");
        }
        LocalDate verifiedBirthDate = requireAdultBirthDate(birthDate);

        UserDto user = userMapper.findByEmail(email.trim());
        if (user == null || !BCrypt.checkpw(rawPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("�̸��� �Ǵ� ��й�ȣ�� �ùٸ��� �ʽ��ϴ�.");
        }
        if (!"ACTIVE".equals(user.getStatus())) {
            throw new IllegalArgumentException("�̿��� ���ѵǾ��ų� Ż���� �����Դϴ�.");
        }

        LocalDateTime now = LocalDateTime.now();
        userMapper.updateAdultVerification(user.getUserId(), verifiedBirthDate, Boolean.TRUE, now);
        userMapper.updateLastLogin(user.getUserId());
        UserDto profile = userMapper.findById(user.getUserId());
        profile.setCredentialVersion(user.getCredentialVersion());
        return profile;
    }

    public UserDto getUserProfile(Long userId) {
        UserDto user = userMapper.findById(userId);
        if (user == null) {
            throw new IllegalArgumentException("�������� �ʴ� ȸ���Դϴ�.");
        }
        return user;
    }

    private LocalDate requireAdultBirthDate(LocalDate birthDate) {
        if (birthDate == null) {
            throw new IllegalArgumentException("��������� �ʼ� �Է� �׸��Դϴ�.");
        }
        LocalDate today = LocalDate.now();
        if (birthDate.isAfter(today)) {
            throw new IllegalArgumentException("�ùٸ� ��������� �Է��� �ּ���.");
        }
        int age = Period.between(birthDate, today).getYears();
        if (age < ADULT_AGE_LIMIT) {
            throw new IllegalArgumentException("�� 19�� �̻� �̿��� �� �ֽ��ϴ�.");
        }
        return birthDate;
    }

    private void validateRegisterInput(UserDto req) {
        if (req == null || isBlank(req.getEmail()) || isBlank(req.getPassword()) || isBlank(req.getNickname())) {
            throw new IllegalArgumentException("�̸���, ��й�ȣ, �г����� �ʼ� �Է� �׸��Դϴ�.");
        }
        if (req.getPassword().length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalArgumentException("��й�ȣ�� 6�� �̻��̾�� �մϴ�.");
        }
    }

    private boolean isBlank(String str) {
        return str == null || str.trim().isEmpty();
    }
}