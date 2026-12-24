package com.project.casino.service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.casino.mapper.AdminMapper;

@Service
public class AdminService {

    @Autowired
    private AdminMapper adminMapper;

    public List getUsers(String keyword, String status) {
        return adminMapper.findAdminUsers(keyword, status);
    }

    @Transactional
    public void updateUserStatus(Long adminId, Long userId, String status, String ip) {
        if (!"ACTIVE".equals(status) && !"SUSPENDED".equals(status)) {
            throw new IllegalArgumentException("유효하지 않은 회원 상태입니다.");
        }
        adminMapper.updateUserStatus(userId, status);
        adminMapper.insertAuditLog(adminId, "USER_STATUS", "USER", userId,
                "status=" + status, ip);
    }

    @Transactional
    public void adjustUserChips(Long adminId, Long userId, long amount, String memo, String ip) {
        if (amount == 0) {
            throw new IllegalArgumentException("조정할 칩 금액은 0이 될 수 없습니다.");
        }
        Long before = adminMapper.lockChipBalance(userId);
        if (before == null) throw new IllegalArgumentException("존재하지 않는 회원입니다.");
        long after;
        try {
            after = Math.addExact(before, amount);
        } catch (ArithmeticException ex) {
            throw new IllegalArgumentException("칩 잔액 한도를 초과합니다.");
        }
        if (after < 0) throw new IllegalArgumentException("잔액보다 많은 칩을 차감할 수 없습니다.");
        if (adminMapper.addUserChips(userId, amount) != 1
                || adminMapper.insertChipTransaction(userId, "ADMIN_ADJUST", amount, before, after, memo) != 1) {
            throw new IllegalStateException("칩 조정 내역을 저장하지 못했습니다.");
        }
        adminMapper.insertAuditLog(adminId, "CHIP_ADJUST", "USER", userId,
                "amount=" + amount + ", memo=" + memo, ip);
    }

    public Map getSalesSummary() {
        Map res = new HashMap();
        res.put("totals", adminMapper.findSalesTotals());
        res.put("byGame", adminMapper.findSalesByGame());
        res.put("daily", adminMapper.findDailySales());
        return res;
    }

    public List getAuditLogs(String actionType) {
        return adminMapper.findAuditLogs(actionType);
    }

    public List getChipTransactions(String txType, Long minAmount) {
        return adminMapper.findChipTransactions(txType, minAmount);
    }

    public List getInquiries(String status) {
        return adminMapper.findInquiries(status);
    }

    @Transactional
    public void replyInquiry(Long adminId, Long inquiryId, String reply, String status, String ip) {
        if (reply == null || reply.trim().isEmpty()) {
            throw new IllegalArgumentException("답변 내용을 입력해 주세요.");
        }
        adminMapper.updateInquiryReply(inquiryId, adminId, reply.trim(), status);
        adminMapper.insertAuditLog(adminId, "INQUIRY_REPLY", "INQUIRY", inquiryId,
                "status=" + status, ip);
    }

    public Map getOperationsOverview() {
        Map res = new HashMap();
        res.put("rooms", adminMapper.findRoomsOverview());
        res.put("games", adminMapper.findGamesOverview());
        res.put("vipTiers", adminMapper.findVipTiersOverview());
        res.put("notice", adminMapper.findActiveNotice());
        return res;
    }

    @Transactional
    public void updateRoomStatus(Long adminId, Long roomId, String status, String ip) {
        adminMapper.updateRoomStatus(roomId, status);
        adminMapper.insertAuditLog(adminId, "ROOM_STATUS", "ROOM", roomId,
                "status=" + status, ip);
    }

    @Transactional
    public void updateGameConfig(Long adminId, String gameCode, Map body, String ip) {
        Integer isActive = body.get("isActive") != null ? Integer.parseInt(String.valueOf(body.get("isActive"))) : 1;
        Long minBet = body.get("defaultMinBet") != null ? Long.parseLong(String.valueOf(body.get("defaultMinBet"))) : 100L;
        Long maxBet = body.get("defaultMaxBet") != null ? Long.parseLong(String.valueOf(body.get("defaultMaxBet"))) : 10000L;
        if ((isActive != 0 && isActive != 1) || minBet <= 0 || maxBet < minBet) {
            throw new IllegalArgumentException("활성 상태와 최소·최대 베팅 금액을 확인해 주세요.");
        }
        if (adminMapper.updateGameConfig(gameCode, isActive, minBet, maxBet) != 1) {
            throw new IllegalArgumentException("게임 설정을 저장할 수 없습니다.");
        }
        adminMapper.insertAuditLog(adminId, "GAME_CONFIG", "GAME", null,
                "game=" + gameCode + ", active=" + isActive + ", min=" + minBet + ", max=" + maxBet, ip);
    }

    @Transactional
    public void saveNotice(Long adminId, Map body, String ip) {
        String title = String.valueOf(body.getOrDefault("title", "시스템 공지"));
        String message = String.valueOf(body.getOrDefault("message", ""));
        String level = String.valueOf(body.getOrDefault("level", "INFO"));
        adminMapper.deactivateAllNotices();
        adminMapper.insertNotice(title, message, level, adminId);
        adminMapper.insertAuditLog(adminId, "NOTICE_UPDATE", "NOTICE", null, title, ip);
    }

    public Map getLayout() {
        Map res = new HashMap();
        res.put("zones", adminMapper.findZones());
        res.put("placements", adminMapper.findPlacements());
        return res;
    }

    @Transactional
    public Map createPlacement(Long adminId, Map body, String ip) {
        body.put("updatedBy", adminId);
        adminMapper.insertPlacement(body);
        Object id = body.get("placementId");
        adminMapper.insertAuditLog(adminId, "LAYOUT_CREATE", "LAYOUT",
                id != null ? Long.parseLong(String.valueOf(id)) : null,
                String.valueOf(body.get("objectName")), ip);
        return body;
    }

    @Transactional
    public void savePlacements(Long adminId, List placements, String ip) {
        if (placements != null) {
            for (Object obj : placements) {
                Map item = (Map) obj;
                item.put("updatedBy", adminId);
                adminMapper.updatePlacementTransform(item);
            }
        }
        adminMapper.insertAuditLog(adminId, "LAYOUT_SAVE", "LAYOUT", null,
                "count=" + (placements != null ? placements.size() : 0), ip);
    }

    @Transactional
    public void deletePlacement(Long adminId, Long placementId, String ip) {
        adminMapper.deletePlacement(placementId);
        adminMapper.insertAuditLog(adminId, "LAYOUT_DELETE", "LAYOUT", placementId, null, ip);
    }
}