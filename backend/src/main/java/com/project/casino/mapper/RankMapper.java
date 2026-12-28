package com.project.casino.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Param;

import com.project.casino.dto.RankingSnapshotDto;
import com.project.casino.dto.UserGameStatsDto;

public interface RankMapper {
    List<UserGameStatsDto> findStatsByUserId(@Param("userId") Long userId);

    UserGameStatsDto findStatsByUserAndGame(@Param("userId") Long userId, @Param("gameCode") String gameCode);

    int upsertUserGameStats(UserGameStatsDto stats);

    List<RankingSnapshotDto> findLiveRankingByChips(@Param("limit") int limit);

    List<RankingSnapshotDto> findLiveRankingByStats(@Param("metricType") String metricType, @Param("limit") int limit);

    boolean hasExternalResults();

    String sumDailyGameProfit(@Param("userId") Long userId, @Param("external") boolean external);

    List<java.util.Map<String, Object>> findRecentGameResults(
            @Param("userId") Long userId, @Param("external") boolean external);

    List<RankingSnapshotDto> findWinRateRanking(
            @Param("gameCode") String gameCode, @Param("minimumPlays") int minimumPlays,
            @Param("limit") int limit);

    List<RankingSnapshotDto> findRankingSnapshots(
            @Param("periodType") String periodType,
            @Param("metricType") String metricType,
            @Param("periodKey") String periodKey,
            @Param("limit") int limit);

    int deleteRankingSnapshots(
            @Param("periodType") String periodType,
            @Param("metricType") String metricType,
            @Param("periodKey") String periodKey);

    int insertRankingSnapshot(RankingSnapshotDto snapshot);
}