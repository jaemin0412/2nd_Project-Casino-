package com.project.casino.controller;

import java.util.Map;
import javax.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import com.project.casino.common.ApiResponse;
import com.project.casino.common.AuthHelper;
import com.project.casino.service.SecretSkinRewardService;

@RestController
@RequestMapping("/api/skins/secret-claim")
public class SecretSkinRewardController {
    @Autowired private SecretSkinRewardService rewards;

    @PostMapping
    public ApiResponse<Map<String, Object>> claim(@RequestBody Map<String, String> request, HttpSession session) {
        return ApiResponse.ok(rewards.claim(AuthHelper.getLoginUserId(session), request.get("itemCode")));
    }
}
