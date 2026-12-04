package com.project.casino.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.casino.dto.ChipTransactionDto;
import com.project.casino.dto.UserDto;
import com.project.casino.mapper.ChipMapper;
import com.project.casino.mapper.UserMapper;

@Service
public class ChipService {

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

    @Transactional
    public ChipTransactionDto charge(Long userId, Long amount, String memo) {
        validateAmount(amount);
        UserDto beforeUser = getBalance(userId);
        Long balanceBefore = beforeUser.getChipBalance();

        int updated = chipMapper.addChipBalance(userId, amount);
        if (updated == 0) {
            throw new IllegalArgumentException("칩 충전에 실패했습니다.");
        }

        UserDto afterUser = getBalance(userId);
        ChipTransactionDto tx = new ChipTransactionDto();
        tx.setUserId(userId);
        tx.setTxType("CHARGE");
        tx.setAmount(amount);
        tx.setBalanceBefore(balanceBefore);
        tx.setBalanceAfter(afterUser.getChipBalance());
        tx.setRefType("EXCHANGE");
        tx.setMemo((memo == null || memo.trim().isEmpty())
                ? "환전소 칩 충전" : memo.trim());

        chipMapper.insertChipTransaction(tx);
        return tx;
    }

    @Transactional
    public ChipTransactionDto withdraw(Long userId, Long amount, String memo) {
        validateAmount(amount);
        UserDto beforeUser = getBalance(userId);
        Long balanceBefore = beforeUser.getChipBalance();

        int updated = chipMapper.subtractChipBalance(userId, amount);
        if (updated == 0) {
            throw new IllegalArgumentException("보유 칩이 부족합니다.");
        }

        UserDto afterUser = getBalance(userId);
        ChipTransactionDto tx = new ChipTransactionDto();
        tx.setUserId(userId);
        tx.setTxType("WITHDRAW");
        tx.setAmount(amount);
        tx.setBalanceBefore(balanceBefore);
        tx.setBalanceAfter(afterUser.getChipBalance());
        tx.setRefType("EXCHANGE");
        tx.setMemo((memo == null || memo.trim().isEmpty())
                ? "환전소 칩 환전" : memo.trim());

        chipMapper.insertChipTransaction(tx);
        return tx;
    }

    public List<ChipTransactionDto> getTransactions(Long userId) {
        getBalance(userId);
        return chipMapper.findTransactionsByUserId(userId);
    }

    private void validateAmount(Long amount) {
        if (amount == null || amount <= 0) {
            throw new IllegalArgumentException("금액은 1 이상의 정수여야 합니다.");
        }
    }
}