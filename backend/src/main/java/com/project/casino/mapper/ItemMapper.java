package com.project.casino.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Param;

import com.project.casino.dto.ItemDto;
import com.project.casino.dto.UserInventoryDto;

public interface ItemMapper {
    List<ItemDto> findAllItems(@Param("slotType") String slotType);

    ItemDto findItemByCode(@Param("itemCode") String itemCode);

    Long findItemIdByCode(@Param("itemCode") String itemCode);

    List<UserInventoryDto> findInventoryByUserId(@Param("userId") Long userId);

    UserInventoryDto findInventoryByUserAndItem(@Param("userId") Long userId, @Param("itemId") Long itemId);

    int insertInventory(UserInventoryDto inventory);

    int equipItem(@Param("inventoryId") Long inventoryId, @Param("userId") Long userId);
    
    String findSlotTypeByInventoryId(@Param("inventoryId") Long inventoryId, @Param("userId") Long userId);

    int unequipBySlotType(@Param("userId") Long userId, @Param("slotType") String slotType);

    int unequipItem(@Param("inventoryId") Long inventoryId, @Param("userId") Long userId);
}