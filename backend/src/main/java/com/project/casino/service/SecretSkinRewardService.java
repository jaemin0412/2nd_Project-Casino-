package com.project.casino.service;

import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.project.casino.dto.AvatarSkinDto;
import com.project.casino.mapper.AvatarSkinMapper;

@Service
public class SecretSkinRewardService {
    private static final Map<String, String> KEYS = Map.of("IRONMAN", "KEY_JM", "HULK", "KEY_JS", "SASUKE", "KEY_BG");
    @Autowired private AvatarSkinMapper skins;
    @Autowired private SecretKeyService keys;
    @Autowired private AvatarSkinService skinService;

    @Transactional
    public Map<String, Object> claim(Long userId, String code) {
        if (code == null || !KEYS.containsKey(code)) throw new IllegalArgumentException("획득할 수 없는 스킨입니다.");
        if (skins.lockUser(userId) == null) throw new IllegalArgumentException("회원 정보를 찾을 수 없습니다.");
        if (!keys.canEnter(userId, KEYS.get(code))) throw new IllegalArgumentException("해당 비밀방 열쇠가 필요합니다.");
        AvatarSkinDto item = skins.catalog(userId).stream()
            .filter(skin -> code.equals(skin.getItemCode())).findFirst()
            .orElseThrow(() -> new IllegalArgumentException("스킨 정보를 찾을 수 없습니다."));
        if (item.getInventoryId() == null && skins.addOwned(userId, item.getItemId()) != 1)
            throw new IllegalStateException("스킨 지급에 실패했습니다.");
        return skinService.state(userId);
    }
}
