package com.project.casino.dto;

import java.sql.Timestamp;

public class ChipTransactionDto {
    private Long txId;
    private Long userId;
    private String txType;
    private Long amount;
    private Long balanceBefore;
    private Long balanceAfter;
    private String refType;
    private Long refId;
    private String memo;
    private Timestamp createdAt;

    public Long getTxId() { return txId; }
    public void setTxId(Long txId) { this.txId = txId; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getTxType() { return txType; }
    public void setTxType(String txType) { this.txType = txType; }

    public Long getAmount() { return amount; }
    public void setAmount(Long amount) { this.amount = amount; }

    public Long getBalanceBefore() { return balanceBefore; }
    public void setBalanceBefore(Long balanceBefore) { this.balanceBefore = balanceBefore; }

    public Long getBalanceAfter() { return balanceAfter; }
    public void setBalanceAfter(Long balanceAfter) { this.balanceAfter = balanceAfter; }

    public String getRefType() { return refType; }
    public void setRefType(String refType) { this.refType = refType; }

    public Long getRefId() { return refId; }
    public void setRefId(Long refId) { this.refId = refId; }

    public String getMemo() { return memo; }
    public void setMemo(String memo) { this.memo = memo; }

    public Timestamp getCreatedAt() { return createdAt; }
    public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }

    public String getAmountText() { return amount == null ? null : amount.toString(); }
    public String getBalanceAfterText() { return balanceAfter == null ? null : balanceAfter.toString(); }
    public String getBalanceBeforeText() { return balanceBefore == null ? null : balanceBefore.toString(); }
}