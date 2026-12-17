package com.project.casino.service.game.dice;

import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.casino.dto.ChipTransactionDto;
import com.project.casino.mapper.ChipMapper;
import com.project.casino.mapper.UserMapper;

@Service
public class DiceChipStore {
    private final ChipMapper chips;
    private final UserMapper users;

    public DiceChipStore(ChipMapper chips, UserMapper users) {
        this.chips = chips;
        this.users = users;
    }

    public long balance(long user) {
        return users.findById(user).getChipBalance();
    }

    @Transactional
    public long stake(long user, long amount, String memo) {
        if (chips.subtractChipBalance(user, amount) != 1) {
            throw new IllegalArgumentException("DICE_INSUFFICIENT_CHIPS");
        }
        return record(user, -amount, "BET", "DICE_STAKE", null, memo);
    }

    @Transactional
    public void settle(Map<Long, Long> payouts) {
        payouts.forEach(this::settleStake);
    }

    @Transactional
    public void recover() {
        for (long id : chips.findOpenDiceStakes()) {
            ChipTransactionDto stake = chips.lockDiceStake(id);
            if (stake != null) settleStake(id, -stake.getAmount());
        }
    }

    private void settleStake(long id, long payout) {
        ChipTransactionDto stake = chips.lockDiceStake(id);
        if (stake == null || chips.findDiceSettlement(id) != null) return;
        long user = stake.getUserId();
        if (payout > 0 && chips.addChipBalance(user, payout) != 1) {
            throw new IllegalStateException("DICE_SETTLEMENT_FAILED");
        }
        String type = payout == 0 ? "LOSS" : payout == -stake.getAmount() ? "REFUND" : "WIN";
        record(user, payout, type, "DICE_SETTLEMENT", id, stake.getMemo());
    }

    private long record(long user, long delta, String type, String reference, Long id, String memo) {
        long balance = balance(user);
        ChipTransactionDto tx = new ChipTransactionDto();
        tx.setUserId(user);
        tx.setTxType(type);
        tx.setAmount(delta);
        tx.setBalanceBefore(balance - delta);
        tx.setBalanceAfter(balance);
        tx.setRefType(reference);
        tx.setRefId(id);
        tx.setMemo(memo);
        chips.insertChipTransaction(tx);
        return tx.getTxId();
    }
}
