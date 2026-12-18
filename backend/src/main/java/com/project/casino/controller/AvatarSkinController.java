package com.project.casino.controller;

import java.util.Map;
import javax.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import com.project.casino.common.ApiResponse;
import com.project.casino.common.AuthHelper;
import com.project.casino.service.AvatarSkinService;

@RestController
@RequestMapping("/api/skins")
public class AvatarSkinController {
    @Autowired private AvatarSkinService skins;
    
    @GetMapping
    public ApiResponse<Map<String, Object>> state(HttpSession session) {
        return ApiResponse.ok(skins.state(AuthHelper.getLoginUserId(session)));
    }

    @PostMapping("/purchase")
    public ApiResponse<Map<String, Object>> purchase(@RequestBody Map<String, String> request, HttpSession session) {
        return ApiResponse.ok(skins.purchase(AuthHelper.getLoginUserId(session), request.get("itemCode")));
    }

    @PostMapping("/equip")
    public ApiResponse<Map<String, Object>> equip(@RequestBody Map<String, String> request, HttpSession session) {
        return ApiResponse.ok(skins.equip(AuthHelper.getLoginUserId(session), request.get("itemCode")));
    }

    @PostMapping("/unequip")
    public ApiResponse<Map<String, Object>> unequip(HttpSession session) {
        return ApiResponse.ok(skins.unequip(AuthHelper.getLoginUserId(session)));
    }
}