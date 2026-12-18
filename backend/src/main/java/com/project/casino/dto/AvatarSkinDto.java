package com.project.casino.dto;

public class AvatarSkinDto {
    private Long itemId;
    private String itemCode;
    private String itemName;
    private Long priceChips;
    private Integer requiredVipLevel;
    private String assetUrl;
    private Long inventoryId;
    private Boolean equipped;

    public Long getItemId() { return itemId; }
    public void setItemId(Long value) { itemId = value; }
    public String getItemCode() { return itemCode; }
    public void setItemCode(String value) { itemCode = value; }
    public String getItemName() { return itemName; }
    public void setItemName(String value) { itemName = value; }
    public Long getPriceChips() { return priceChips; }
    public void setPriceChips(Long value) { priceChips = value; }
    public Integer getRequiredVipLevel() { return requiredVipLevel; }
    public void setRequiredVipLevel(Integer value) { requiredVipLevel = value; }
    public String getAssetUrl() { return assetUrl; }
    public void setAssetUrl(String value) { assetUrl = value; }
    public Long getInventoryId() { return inventoryId; }
    public void setInventoryId(Long value) { inventoryId = value; }
    public Boolean getEquipped() { return equipped; }
    public void setEquipped(Boolean value) { equipped = value; }
}