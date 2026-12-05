package com.project.casino.dto;

public class ItemDto {
    private Long itemId;
    private String itemCode;
    private String itemName;
    private String slotType;
    private Integer requiredVipLevel;
    private Long priceChips;
    private String assetUrl;
    private Integer isActive;

    public Long getItemId() { return itemId; }
    public void setItemId(Long itemId) { this.itemId = itemId; }

    public String getItemCode() { return itemCode; }
    public void setItemCode(String itemCode) { this.itemCode = itemCode; }

    public String getItemName() { return itemName; }
    public void setItemName(String itemName) { this.itemName = itemName; }

    public String getSlotType() { return slotType; }
    public void setSlotType(String slotType) { this.slotType = slotType; }

    public Integer getRequiredVipLevel() { return requiredVipLevel; }
    public void setRequiredVipLevel(Integer requiredVipLevel) { this.requiredVipLevel = requiredVipLevel; }

    public Long getPriceChips() { return priceChips; }
    public void setPriceChips(Long priceChips) { this.priceChips = priceChips; }

    public String getAssetUrl() { return assetUrl; }
    public void setAssetUrl(String assetUrl) { this.assetUrl = assetUrl; }

    public Integer getIsActive() { return isActive; }
    public void setIsActive(Integer isActive) { this.isActive = isActive; }
}