package com.project.casino.service;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.Set;
import java.util.UUID;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.project.casino.dto.UserDto;

@Service
public class PokerSettlementService {
    private static final Set<String> VARIANTS = Set.of("HOLDEM", "SEVEN_CARD", "SEOTDA");
    private final ObjectMapper json = new ObjectMapper();
    private final ChipService chips;
    private final ExternalGameStatsService stats;

    public PokerSettlementService(ChipService chips, ExternalGameStatsService stats) {
        this.chips = chips;
        this.stats = stats;
    }

    @Transactional
    public UserDto settle(long userId, String receipt, String memo) {
        JsonNode proof = verify(receipt);
        long wagered = proof.path("wagered").asLong(-1);
        long payout = proof.path("payout").asLong(-1);
        String variant = proof.path("variant").asText();
        String id = proof.path("id").asText();
        try {
            UUID.fromString(id);
        } catch (IllegalArgumentException invalid) {
            throw invalidReceipt();
        }
        if (proof.path("userId").asLong(-1) != userId || !VARIANTS.contains(variant)
                || wagered <= 0 || payout < 0) {
            throw invalidReceipt();
        }
        if (!stats.record("POKER:" + id, userId, "POKER", variant, wagered, payout)) {
            return chips.getBalance(userId);
        }
        return chips.settleCardGame(userId, payout - wagered, memo);
    }

    private JsonNode verify(String receipt) {
        String secret = System.getenv("CASINO_SETTLEMENT_SECRET");
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("포커 정산 연결 설정을 확인해 주세요.");
        }
        String[] parts = receipt.split("[.]", -1);
        if (receipt.length() > 1024 || parts.length != 2) throw invalidReceipt();

        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] expected = mac.doFinal(parts[0].getBytes(StandardCharsets.US_ASCII));
            if (!MessageDigest.isEqual(expected, Base64.getUrlDecoder().decode(parts[1]))) {
                throw invalidReceipt();
            }
            return json.readTree(Base64.getUrlDecoder().decode(parts[0]));
        } catch (GeneralSecurityException | java.io.IOException | IllegalArgumentException invalid) {
            throw invalidReceipt();
        }
    }

    private IllegalArgumentException invalidReceipt() {
        return new IllegalArgumentException("포커 정산 정보가 올바르지 않습니다.");
    }
}
