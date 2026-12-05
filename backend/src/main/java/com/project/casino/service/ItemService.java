package com.project.casino.service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.casino.dto.ChipTransactionDto;
import com.project.casino.dto.ItemDto;
import com.project.casino.dto.UserDto;
import com.project.casino.dto.UserInventoryDto;
import com.project.casino.mapper.ChipMapper;
import com.project.casino.mapper.ItemMapper;
import com.project.casino.mapper.UserMapper;

@Service
public class ItemService {

    @Autowired
    private ItemMapper itemMapper;

    @Autowired
    private ChipMapper chipMapper;

    @Autowired
    private UserMapper userMapper;

    public List<ItemDto> getItems(String slotType) {
        String normalizedSlot = (slotType != null && !slotType.trim().isEmpty())
                ? slotType.trim().toUpperCase() : null;
        return itemMapper.findAllItems(normalizedSlot);
    }

    public ItemDto getItem(String itemCode) {
        if (itemCode == null || itemCode.trim().isEmpty()) {
            throw new IllegalArgumentException("아이템 코드는 필수입니다.");
        }
        ItemDto item = itemMapper.findItemByCode(itemCode.trim().toUpperCase());
        if (item == null) {
            throw new IllegalArgumentException("존재하지 않는 아이템입니다.");
        }
        return item;
    }

    public List<UserInventoryDto> getInventory(Long userId) {
        if (userId == null) {
            throw new IllegalArgumentException("회원 ID는 필수입니다.");
        }
        UserDto user = userMapper.findById(userId);
        if (user == null) {
            throw new IllegalArgumentException("존재하지 않는 회원입니다.");
        }
        return itemMapper.findInventoryByUserId(userId);
    }

    @Transactional
    public Map<String, Object> purchaseItem(Long userId, String itemCode) {
        if (userId == null) {
            throw new IllegalArgumentException("회원 ID는 필수입니다.");
        }

        UserDto beforeUser = userMapper.findById(userId);
        if (beforeUser == null) {
            throw new IllegalArgumentException("존재하지 않는 회원입니다.");
        }

        ItemDto item = getItem(itemCode);
        if (item.getIsActive() == null || item.getIsActive() != 1) {
            throw new IllegalArgumentException("현재 판매 중이지 않은 아이템입니다.");
        }

        Long itemId = item.getItemId() != null ? item.getItemId() : itemMapper.findItemIdByCode(item.getItemCode());
        if (itemId == null) {
            throw new IllegalArgumentException("아이템 ID를 찾을 수 없습니다.");
        }

        if (item.getRequiredVipLevel() != null && beforeUser.getVipTierLevel() != null
                && beforeUser.getVipTierLevel() < item.getRequiredVipLevel()) {
            throw new IllegalArgumentException("구매에 필요한 VIP 등급(" + item.getRequiredVipLevel() + ")이 부족합니다.");
        }

        UserInventoryDto existing = itemMapper.findInventoryByUserAndItem(userId, itemId);
        if (existing != null) {
            throw new IllegalArgumentException("이미 보유 중인 아이템입니다.");
        }

        long price = (item.getPriceChips() != null) ? item.getPriceChips() : 0L;
        if (price < 0) {
            throw new IllegalArgumentException("잘못된 아이템 가격입니다.");
        }

        Long balanceBefore = beforeUser.getChipBalance();
        Long balanceAfter = balanceBefore;

        if (price > 0) {
            int subtracted = chipMapper.subtractChipBalance(userId, price);
            if (subtracted == 0) {
                throw new IllegalArgumentException("보유 칩이 부족합니다.");
            }

            UserDto afterUser = userMapper.findById(userId);
            balanceAfter = afterUser.getChipBalance();

            ChipTransactionDto tx = new ChipTransactionDto();
            tx.setUserId(userId);
            tx.setTxType("SHOP_BUY");
            tx.setAmount(-price);
            tx.setBalanceBefore(balanceBefore);
            tx.setBalanceAfter(balanceAfter);
            tx.setRefType("ITEM");
            tx.setRefId(itemId);
            tx.setMemo(item.getItemName() + " (" + item.getItemCode() + ") 구매");
            chipMapper.insertChipTransaction(tx);
        }

        UserInventoryDto inventory = new UserInventoryDto();
        inventory.setUserId(userId);
        inventory.setItemId(itemId);
        inventory.setIsEquipped(0);
        itemMapper.insertInventory(inventory);

        Map<String, Object> result = new HashMap<>();
        result.put("userId", userId);
        result.put("item", item);
        result.put("inventory", inventory);
        result.put("balanceBefore", balanceBefore);
        result.put("balanceAfter", balanceAfter);
        return result;
    }

    @Transactional
    public void equipItem(Long userId, Long inventoryId) {
        if (userId == null || inventoryId == null) {
            throw new IllegalArgumentException("회원 ID와 인벤토리 ID는 필수입니다.");
        }

        String slotType = itemMapper.findSlotTypeByInventoryId(inventoryId, userId);
        if (slotType == null) {
            throw new IllegalArgumentException("보유 중인 인벤토리 아이템을 찾을 수 없습니다.");
        }

        itemMapper.unequipBySlotType(userId, slotType);

        int updated = itemMapper.equipItem(inventoryId, userId);
        if (updated == 0) {
            throw new IllegalArgumentException("아이템 장착 처리에 실패했습니다.");
        }
    }

    @Transactional
    public void unequipItem(Long userId, Long inventoryId) {
        if (userId == null || inventoryId == null) {
            throw new IllegalArgumentException("회원 ID와 인벤토리 ID는 필수입니다.");
        }

        int updated = itemMapper.unequipItem(inventoryId, userId);
        if (updated == 0) {
            throw new IllegalArgumentException("현재 장착 중인 아이템을 찾을 수 없습니다.");
        }
    }
}