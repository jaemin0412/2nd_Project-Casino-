package com.project.casino.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Param;

import com.project.casino.dto.ItemDto;

public interface ItemMapper {
    List<ItemDto> findAllItems(@Param("slotType") String slotType);

    ItemDto findItemByCode(@Param("itemCode") String itemCode);
}