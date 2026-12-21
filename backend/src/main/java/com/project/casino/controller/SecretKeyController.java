package com.project.casino.controller;

import java.util.Map;
import javax.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import com.project.casino.common.ApiResponse;
import com.project.casino.common.AuthHelper;
import com.project.casino.service.SecretKeyService;

@RestController
@RequestMapping("/api/secret-keys")
public class SecretKeyController {
    @Autowired private SecretKeyService keys;
    @PostMapping("/progress")
    public ApiResponse<Map<String,Object>> progress(HttpSession session) {
        return ApiResponse.ok(keys.progress(AuthHelper.getLoginUserId(session)));
    }
    @PostMapping("/craft")
    public ApiResponse<Map<String,Object>> craft(HttpSession session) {
        return ApiResponse.ok(keys.craft(AuthHelper.getLoginUserId(session)));
    }
    @GetMapping("/access/{keyCode}")
    public ApiResponse<Boolean> access(@PathVariable("keyCode") String keyCode,HttpSession session) {
        return ApiResponse.ok(keys.canEnter(AuthHelper.getLoginUserId(session),keyCode));
    }
}
