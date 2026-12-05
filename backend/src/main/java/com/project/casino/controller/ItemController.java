package com.project.casino.controller;

import java.util.Map;

import javax.servlet.http.HttpSession;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.project.casino.common.ApiResponse;
import com.project.casino.common.AuthHelper;
import com.project.casino.dto.ItemDto;
import com.project.casino.service.ItemService;

@RestController
@RequestMapping("/api/items")
public class ItemController {

    @Autowired
    private ItemService itemService;

    @GetMapping
    public ResponseEntity<ApiResponse<Object>> getItems(
            @RequestParam(value = "slotType", required = false) String slotType) {
        return ResponseEntity.ok(ApiResponse.ok(itemService.getItems(slotType)));
    }

    @GetMapping("/{itemCode}")
    public ResponseEntity<ApiResponse<ItemDto>> getItem(@PathVariable("itemCode") String itemCode) {
        return ResponseEntity.ok(ApiResponse.ok(itemService.getItem(itemCode)));
    }

    @GetMapping("/inventory/{userId}")
    public ResponseEntity<ApiResponse<Object>> getInventory(
            @PathVariable("userId") Long userId,
            HttpSession session) {
        AuthHelper.requireSelfOrAdmin(session, userId);
        return ResponseEntity.ok(ApiResponse.ok(itemService.getInventory(userId)));
    }

    @PostMapping("/purchase")
    public ResponseEntity<ApiResponse<Object>> purchaseItem(
            @RequestBody Map<String, Object> req,
            HttpSession session) {
        Long reqUserId = req.get("userId") != null ? ((Number) req.get("userId")).longValue() : null;
        Long userId = AuthHelper.resolveSelfOrAdminUserId(session, reqUserId);
        String itemCode = req.get("itemCode") != null ? String.valueOf(req.get("itemCode")) : null;

        Object purchased = itemService.purchaseItem(userId, itemCode);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(purchased, "아이템 구매가 완료되었습니다."));
    }

    @PostMapping("/equip")
    public ResponseEntity<ApiResponse<Void>> equipItem(
            @RequestBody Map<String, Object> req,
            HttpSession session) {
        Long reqUserId = req.get("userId") != null ? ((Number) req.get("userId")).longValue() : null;
        Long userId = AuthHelper.resolveSelfOrAdminUserId(session, reqUserId);
        Long inventoryId = req.get("inventoryId") != null ? ((Number) req.get("inventoryId")).longValue() : null;

        itemService.equipItem(userId, inventoryId);
        return ResponseEntity.ok(ApiResponse.ok(null, "아이템이 장착되었습니다."));
    }

    @PostMapping("/unequip")
    public ResponseEntity<ApiResponse<Void>> unequipItem(
            @RequestBody Map<String, Object> req,
            HttpSession session) {
        Long reqUserId = req.get("userId") != null ? ((Number) req.get("userId")).longValue() : null;
        Long userId = AuthHelper.resolveSelfOrAdminUserId(session, reqUserId);
        Long inventoryId = req.get("inventoryId") != null ? ((Number) req.get("inventoryId")).longValue() : null;

        itemService.unequipItem(userId, inventoryId);
        return ResponseEntity.ok(ApiResponse.ok(null, "아이템 장착이 해제되었습니다."));
    }
}