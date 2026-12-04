package com.project.casino.dto;

import java.sql.Timestamp;

public class UserInventoryDto {
    private Long inventoryId;
    private Long userId;
    private Long itemId;
    private Integer isEquipped;
    private Timestamp acquiredAt;

    public Long getInventoryId() { return inventoryId; }
    public void setInventoryId(Long inventoryId) { this.inventoryId = inventoryId; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public Long getItemId() { return itemId; }
    public void setItemId(Long itemId) { this.itemId = itemId; }

    public Integer getIsEquipped() { return isEquipped; }
    public void setIsEquipped(Integer isEquipped) { this.isEquipped = isEquipped; }

    public Timestamp getAcquiredAt() { return acquiredAt; }
    public void setAcquiredAt(Timestamp acquiredAt) { this.acquiredAt = acquiredAt; }
}