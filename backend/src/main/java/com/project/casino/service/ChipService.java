package com.project.casino.service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.casino.dto.ChipTransactionDto;
import com.project.casino.dto.UserDto;
import com.project.casino.dto.VipTierDto;
import com.project.casino.mapper.ChipMapper;
import com.project.casino.mapper.UserMapper;

@Service
public class ChipService {

    private static final long BANKRUPTCY_THRESHOLD = 1_000L;
    private static final long BANKRUPTCY_RELIEF_AMOUNT = 5_000L;
    private static final int DAILY_RELIEF_LIMIT = 2;

    private static final long MIN_EXCHANGE_AMOUNT = 10_000L;
    private static final long EXCHANGE_UNIT = 1_000L;
    private static final long MIN_KEEP_BALANCE = 1_000L;

    @Autowired
    private ChipMapper chipMapper;

    @Autowired
    private UserMapper userMapper;

    public UserDto getBalance(Long userId) {
        UserDto user = userMapper.findById(userId);
        if (user == null) {
            throw new IllegalArgumentException("존재하지 않는 회원입니다.");
        }
        return user;
    }

    public List<VipTierDto> getVipTiers() {
        return userMapper.findAllVipTiers();
    }

    public long getDailyExchangeLimit(Integer vipTierLevel) {
        int level = (vipTierLevel != null) ? vipTierLevel : 1;
        switch (level) {
            case 2:
                return 150_000L;
            case 3:
                return 500_000L;
            case 4:
                return 1_500_000L;
            case 5:
                return 5_000_000L;
            default:
                return 50_000L;
        }
    }

    public Map<String, Object> getExchangePolicy(Long userId) {
        UserDto user = getBalance(userId);
        long balance = (user.getChipBalance() != null) ? user.getChipBalance() : 0L;
        int tierLevel = (user.getVipTierLevel() != null) ? user.getVipTierLevel() : 1;

        int todayChargeCount = chipMapper.countTodayCharge(userId);
        long todayExchanged = chipMapper.sumTodayExchange(userId);
        long dailyExchangeLimit = getDailyExchangeLimit(tierLevel);
        long remainingExchangeLimit = Math.max(0L, dailyExchangeLimit - todayExchanged);

        boolean canClaimRelief = balance < BANKRUPTCY_THRESHOLD
                && todayChargeCount < DAILY_RELIEF_LIMIT;

        Map<String, Object> policy = new LinkedHashMap<>();
        policy.put("chipBalance", balance);
        policy.put("vipTierLevel", tierLevel);
        policy.put("bankruptcyThreshold", BANKRUPTCY_THRESHOLD);
        policy.put("reliefAmount", BANKRUPTCY_RELIEF_AMOUNT);
        policy.put("dailyReliefLimit", DAILY_RELIEF_LIMIT);
        policy.put("todayChargeCount", todayChargeCount);
        policy.put("remainingReliefCount", Math.max(0, DAILY_RELIEF_LIMIT - todayChargeCount));
        policy.put("canClaimRelief", canClaimRelief);
        policy.put("minExchangeAmount", MIN_EXCHANGE_AMOUNT);
        policy.put("exchangeUnit", EXCHANGE_UNIT);
        policy.put("minKeepBalance", MIN_KEEP_BALANCE);
        policy.put("dailyExchangeLimit", dailyExchangeLimit);
        policy.put("todayExchanged", todayExchanged);
        policy.put("remainingExchangeLimit", remainingExchangeLimit);
        return policy;
    }

    @Transactional
    public ChipTransactionDto charge(Long userId, Long amount, String memo) {
        if (userId == null) {
            throw new IllegalArgumentException("회원 ID는 필수입니다.");
        }
        UserDto beforeUser = getBalance(userId);
        long balanceBefore = (beforeUser.getChipBalance() != null) ? beforeUser.getChipBalance() : 0L;

        if (balanceBefore >= BANKRUPTCY_THRESHOLD) {
            throw new IllegalArgumentException(
                    "보유 칩이 " + String.format("%,d", BANKRUPTCY_THRESHOLD)
                            + " CHIPS 미만일 때만 파산 구제 충전을 이용할 수 있습니다.");
        }

        int todayCount = chipMapper.countTodayCharge(userId);
        if (todayCount >= DAILY_RELIEF_LIMIT) {
            throw new IllegalArgumentException(
                    "오늘의 파산 구제 충전 횟수(" + DAILY_RELIEF_LIMIT + "회)를 모두 사용했습니다.");
        }

        long grantedAmount = BANKRUPTCY_RELIEF_AMOUNT;
        int updated = chipMapper.addChipBalance(userId, grantedAmount);
        if (updated == 0) {
            throw new IllegalArgumentException("칩 충전에 실패했습니다.");
        }

        UserDto afterUser = getBalance(userId);
        ChipTransactionDto tx = new ChipTransactionDto();
        tx.setUserId(userId);
        tx.setTxType("CHARGE");
        tx.setAmount(grantedAmount);
        tx.setBalanceBefore(balanceBefore);
        tx.setBalanceAfter(afterUser.getChipBalance());
        tx.setRefType("EXCHANGE_DESK");
        tx.setMemo((memo == null || memo.trim().isEmpty())
                ? "파산 구제 칩 지급 (" + (todayCount + 1) + "/" + DAILY_RELIEF_LIMIT + "회)"
                : memo.trim());

        chipMapper.insertChipTransaction(tx);
        return tx;
    }

    @Transactional
    public ChipTransactionDto withdraw(Long userId, Long amount, String memo) {
        validateExchangeAmount(amount);
        UserDto beforeUser = getBalance(userId);
        long balanceBefore = (beforeUser.getChipBalance() != null) ? beforeUser.getChipBalance() : 0L;
        int tierLevel = (beforeUser.getVipTierLevel() != null) ? beforeUser.getVipTierLevel() : 1;

        if (balanceBefore - amount < MIN_KEEP_BALANCE) {
            throw new IllegalArgumentException(
                    "환전 후 최소 " + String.format("%,d", MIN_KEEP_BALANCE)
                            + " CHIPS의 시드머니가 남아야 합니다.");
        }

        long dailyLimit = getDailyExchangeLimit(tierLevel);
        long todayExchanged = chipMapper.sumTodayExchange(userId);
        long remainingLimit = Math.max(0L, dailyLimit - todayExchanged);

        if (amount > remainingLimit) {
            throw new IllegalArgumentException(
                    "현재 VIP 등급의 오늘 잔여 환전 한도("
                            + String.format("%,d", remainingLimit) + " CHIPS)를 초과했습니다.");
        }

        int updated = chipMapper.subtractChipBalance(userId, amount);
        if (updated == 0) {
            throw new IllegalArgumentException("보유 칩이 부족합니다.");
        }

        UserDto afterUser = getBalance(userId);
        ChipTransactionDto tx = new ChipTransactionDto();
        tx.setUserId(userId);
        tx.setTxType("EXCHANGE");
        tx.setAmount(-amount);
        tx.setBalanceBefore(balanceBefore);
        tx.setBalanceAfter(afterUser.getChipBalance());
        tx.setRefType("EXCHANGE_DESK");
        tx.setMemo((memo == null || memo.trim().isEmpty())
                ? "환전소 칩 환전" : memo.trim());

        chipMapper.insertChipTransaction(tx);
        return tx;
    }

    @Transactional
    public ChipTransactionDto claimDailyBonus(Long userId) {
        if (userId == null) {
            throw new IllegalArgumentException("회원 ID는 필수입니다.");
        }
        UserDto beforeUser = getBalance(userId);

        if (chipMapper.countTodayDailyBonus(userId) > 0) {
            throw new IllegalArgumentException("오늘의 일일 VIP 보너스를 이미 수령했습니다.");
        }

        int tierLevel = (beforeUser.getVipTierLevel() != null) ? beforeUser.getVipTierLevel() : 1;
        VipTierDto tier = userMapper.findVipTierByLevel(tierLevel);
        long bonusAmount = (tier != null && tier.getDailyBonusChips() != null)
                ? tier.getDailyBonusChips() : 1000L;

        Long balanceBefore = beforeUser.getChipBalance();
        chipMapper.addChipBalance(userId, bonusAmount);
        UserDto afterUser = getBalance(userId);

        ChipTransactionDto tx = new ChipTransactionDto();
        tx.setUserId(userId);
        tx.setTxType("VIP_BONUS");
        tx.setAmount(bonusAmount);
        tx.setBalanceBefore(balanceBefore);
        tx.setBalanceAfter(afterUser.getChipBalance());
        tx.setRefType("VIP_BONUS");
        tx.setRefId((long) tierLevel);
        tx.setMemo((tier != null ? tier.getTierName() : "VIP") + " 일일 출석 보너스");

        chipMapper.insertChipTransaction(tx);
        return tx;
    }

    public List<ChipTransactionDto> getTransactions(Long userId) {
        getBalance(userId);
        return chipMapper.findTransactionsByUserId(userId);
    }

    private void validateExchangeAmount(Long amount) {
        if (amount == null || amount < MIN_EXCHANGE_AMOUNT) {
            throw new IllegalArgumentException(
                    "최소 환전 금액은 " + String.format("%,d", MIN_EXCHANGE_AMOUNT) + " CHIPS입니다.");
        }
        if (amount % EXCHANGE_UNIT != 0) {
            throw new IllegalArgumentException(
                    "환전 금액은 " + String.format("%,d", EXCHANGE_UNIT) + " CHIPS 단위로 입력해 주세요.");
        }
    }
}