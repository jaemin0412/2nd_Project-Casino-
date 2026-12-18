package com.project.casino.service;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.project.casino.dto.AvatarSkinDto;
import com.project.casino.dto.ChipTransactionDto;
import com.project.casino.dto.UserDto;
import com.project.casino.mapper.AvatarSkinMapper;
import com.project.casino.mapper.ChipMapper;
import com.project.casino.mapper.UserMapper;

@Service
public class AvatarSkinService {
    @Autowired private AvatarSkinMapper skins;
    @Autowired private ChipMapper chips;
    @Autowired private UserMapper users;

    public Map<String, Object> state(Long userId) {
        UserDto user = users.findById(userId);
        if (user == null) throw new IllegalArgumentException("회원 정보를 찾을 수 없습니다.");
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("chipBalance", user.getChipBalance());
        result.put("items", skins.catalog(userId));
        return result;
    }

    private AvatarSkinDto findSkin(Long userId, String code) {
        return skins.catalog(userId).stream()
            .filter(item -> item.getItemCode().equals(code))
            .findFirst().orElseThrow(() -> new IllegalArgumentException("판매 중인 스킨을 찾을 수 없습니다."));
    }

    private UserDto lockUser(Long userId) {
        if (skins.lockUser(userId) == null) throw new IllegalArgumentException("회원 정보를 찾을 수 없습니다.");
        return users.findById(userId);
    }

    @Transactional
    public Map<String, Object> purchase(Long userId, String code) {
        UserDto user = lockUser(userId);
        AvatarSkinDto item = findSkin(userId, code);
        if (item.getInventoryId() != null) throw new IllegalArgumentException("이미 보유한 스킨입니다.");
        int level = user.getVipTierLevel() == null ? 1 : user.getVipTierLevel();
        if (level < item.getRequiredVipLevel()) throw new IllegalArgumentException("구매 가능한 회원 등급이 아닙니다.");
        long price = item.getPriceChips();
        if (price <= 0) throw new IllegalArgumentException("스킨 가격을 확인해 주세요.");
        long before = user.getChipBalance();
        if (chips.subtractChipBalance(userId, price) != 1) throw new IllegalArgumentException("보유 칩이 부족합니다.");
        if (skins.addOwned(userId, item.getItemId()) != 1) throw new IllegalStateException("스킨 지급에 실패했습니다.");
        ChipTransactionDto tx = new ChipTransactionDto();
        tx.setUserId(userId);
        tx.setTxType("SHOP_BUY");
        tx.setRefType("ITEM");
        tx.setRefId(item.getItemId());
        tx.setAmount(-price);
        tx.setBalanceBefore(before);
        tx.setBalanceAfter(before - price);
        tx.setMemo("Avatar skin " + code);
        if (chips.insertChipTransaction(tx) != 1) throw new IllegalStateException("구매 기록 저장에 실패했습니다.");
        return state(userId);
    }

    @Transactional
    public Map<String, Object> equip(Long userId, String code) {
        UserDto user = lockUser(userId);
        AvatarSkinDto item = findSkin(userId, code);
        if (item.getInventoryId() == null) throw new IllegalArgumentException("구매한 스킨만 장착할 수 있습니다.");
        int level = user.getVipTierLevel() == null ? 1 : user.getVipTierLevel();
        if (level < item.getRequiredVipLevel()) throw new IllegalArgumentException("장착 가능한 회원 등급이 아닙니다.");
        if (Boolean.TRUE.equals(item.getEquipped())) return state(userId);
        skins.clearEquipped(userId);
        if (skins.equip(userId, item.getItemId()) != 1) throw new IllegalStateException("스킨 장착에 실패했습니다.");
        return state(userId);
    }

    @Transactional
    public Map<String, Object> unequip(Long userId) {
        lockUser(userId);
        skins.clearEquipped(userId);
        return state(userId);
    }
}