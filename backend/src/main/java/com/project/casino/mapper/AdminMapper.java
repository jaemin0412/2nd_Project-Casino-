package com.project.casino.mapper;

import java.util.List;
import java.util.Map;

import org.apache.ibatis.annotations.Param;

public interface AdminMapper {
    List findAdminUsers(@Param("keyword") String keyword,
                          @Param("status") String status);

    int updateUserStatus(@Param("userId") Long userId, @Param("status") String status);

    Long lockChipBalance(@Param("userId") Long userId);

    int addUserChips(@Param("userId") Long userId, @Param("amount") long amount);

    int insertChipTransaction(@Param("userId") Long userId,
                              @Param("txType") String txType,
                              @Param("amount") long amount,
                              @Param("before") long before,
                              @Param("after") long after,
                              @Param("memo") String memo);

    int insertAuditLog(@Param("adminId") Long adminId,
                       @Param("actionType") String actionType,
                       @Param("targetType") String targetType,
                       @Param("targetId") Long targetId,
                       @Param("detail") String detail,
                       @Param("ipAddress") String ipAddress);

    Map findSalesTotals();

    List findSalesByGame();

    List findDailySales();

    List findAuditLogs(@Param("actionType") String actionType);

    List findChipTransactions(@Param("txType") String txType,
                                @Param("minAmount") Long minAmount);

    List findInquiries(@Param("status") String status);

    int updateInquiryReply(@Param("inquiryId") Long inquiryId,
                           @Param("adminId") Long adminId,
                           @Param("adminReply") String adminReply,
                           @Param("status") String status);

    List findRoomsOverview();

    int updateRoomStatus(@Param("roomId") Long roomId, @Param("status") String status);

    List findGamesOverview();

    int updateGameConfig(@Param("gameCode") String gameCode,
                         @Param("isActive") Integer isActive,
                         @Param("defaultMinBet") Long defaultMinBet,
                         @Param("defaultMaxBet") Long defaultMaxBet);

    List findVipTiersOverview();

    Map findActiveNotice();

    int deactivateAllNotices();

    int insertNotice(@Param("title") String title,
                     @Param("message") String message,
                     @Param("level") String level,
                     @Param("updatedBy") Long updatedBy);

    List findZones();

    List findPlacements();

    int insertPlacement(Map placement);

    int updatePlacementTransform(Map placement);

    int deletePlacement(@Param("placementId") Long placementId);
}