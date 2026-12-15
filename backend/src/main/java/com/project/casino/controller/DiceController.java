package com.project.casino.controller;

import com.project.casino.common.ApiResponse;
import com.project.casino.common.AuthHelper;
import com.project.casino.service.game.dice.DiceTableService;
import java.util.Map;
import javax.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/dice")
public class DiceController {
    private final DiceTableService tables;

    public DiceController(DiceTableService tables) {
        this.tables = tables;
    }

    @GetMapping("/state")
    public ApiResponse<Object> state(HttpSession session) {
        return ApiResponse.ok(tables.state(AuthHelper.getLoginUserId(session)));
    }

    @PostMapping("/actions")
    public ApiResponse<Object> action(HttpSession session, @RequestBody Map<String, Object> body) {
        return ApiResponse.ok(tables.action(AuthHelper.getLoginUserId(session), body));
    }
}
