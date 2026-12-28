package com.project.casino.service;

import java.time.LocalDate;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.casino.dto.GameDto;
import com.project.casino.dto.RankingSnapshotDto;
import com.project.casino.dto.UserDto;
import com.project.casino.dto.UserGameStatsDto;
import com.project.casino.mapper.GameMapper;
import com.project.casino.mapper.RankMapper;
import com.project.casino.mapper.UserMapper;

@Service
public class RankService {

    @Autowired
    private RankMapper rankMapper;

    @Autowired
    private UserMapper userMapper;

    @Autowired
    private GameMapper gameMapper;

    public List<UserGameStatsDto> getUserStats(Long userId) {
        if (userId == null) {
            throw new IllegalArgumentException("회원 ID는 필수입니다.");
        }
        UserDto user = userMapper.findById(userId);
        if (user == null) {
            throw new IllegalArgumentException("존재하지 않는 회원입니다.");
        }
        return rankMapper.findStatsByUserId(userId);
    }

    @Transactional
    public UserGameStatsDto recordGameStat(Long userId, String gameCode, Long wagered, Long payout, Boolean isWin) {
        if (userId == null || gameCode == null || gameCode.trim().isEmpty()) {
            throw new IllegalArgumentException("회원 ID와 게임 코드는 필수입니다.");
        }
        UserDto user = userMapper.findById(userId);
        if (user == null) {
            throw new IllegalArgumentException("존재하지 않는 회원입니다.");
        }

        String normalizedCode = gameCode.trim().toUpperCase();
        GameDto game = gameMapper.findGameByCode(normalizedCode);
        if (game == null) {
            throw new IllegalArgumentException("존재하지 않는 게임 코드입니다.");
        }

        long safeWagered = (wagered != null && wagered > 0) ? wagered : 0L;
        long safePayout = (payout != null && payout > 0) ? payout : 0L;
        long netProfit = safePayout - safeWagered;
        long winIncrement = Boolean.TRUE.equals(isWin) ? 1L : 0L;

        UserGameStatsDto stats = new UserGameStatsDto();
        stats.setUserId(userId);
        stats.setGameCode(normalizedCode);
        stats.setTotalPlays(1L);
        stats.setWinCount(winIncrement);
        stats.setTotalWagered(safeWagered);
        stats.setTotalPayout(safePayout);
        stats.setMaxSingleWin(safePayout);

        rankMapper.upsertUserGameStats(stats);

        // users 테이블 누적 베팅/수익 반영 및 VIP 등급 자동 승급
        userMapper.updateUserStats(userId, safeWagered, netProfit);
        UserDto updatedUser = userMapper.findById(userId);
        if (updatedUser != null && updatedUser.getTotalWagered() != null) {
            Integer eligibleTier = userMapper.findEligibleVipTierLevel(updatedUser.getTotalWagered());
            if (eligibleTier != null
                    && (updatedUser.getVipTierLevel() == null || eligibleTier > updatedUser.getVipTierLevel())) {
                userMapper.updateVipTierLevel(userId, eligibleTier);
            }
        }

        return rankMapper.findStatsByUserAndGame(userId, normalizedCode);
    }

    public List<RankingSnapshotDto> getLiveRanking(String metricType, Integer limit) {
        String normalizedMetric = normalizeMetric(metricType);
        int safeLimit = normalizeLimit(limit);

        List<RankingSnapshotDto> rankings = "BALANCE".equals(normalizedMetric)
                ? rankMapper.findLiveRankingByChips(safeLimit)
                : rankMapper.findLiveRankingByStats(normalizedMetric, safeLimit);

        for (int i = 0; i < rankings.size(); i++) {
            RankingSnapshotDto row = rankings.get(i);
            row.setRankNo(i + 1);
            row.setMetricType(normalizedMetric);
            row.setPeriodType("LIVE");
        }
        return rankings;
    }

    @Transactional(readOnly = true)
    public java.util.Map<String, Object> getMyGameActivity(Long userId) {
        boolean external = rankMapper.hasExternalResults();
        return java.util.Map.of(
                "dailyGameProfitText", rankMapper.sumDailyGameProfit(userId, external),
                "recentResults", rankMapper.findRecentGameResults(userId, external),
                "externalResultsAvailable", external);
    }

    public List<RankingSnapshotDto> getWinRateRanking(String gameCode, Integer minimumPlays, Integer limit) {
        String code = gameCode == null ? "" : gameCode.trim().toUpperCase(java.util.Locale.ROOT);
        if (code.isEmpty() || gameMapper.findGameByCode(code) == null) {
            throw new IllegalArgumentException("조회할 게임을 선택해 주세요.");
        }
        int minimum = minimumPlays == null ? 20 : Math.max(1, Math.min(100, minimumPlays));
        return rankMapper.findWinRateRanking(code, minimum, normalizeLimit(limit));
    }

    public List<RankingSnapshotDto> getSnapshots(String periodType, String metricType, String periodKey, Integer limit) {
        String normalizedPeriod = normalizePeriod(periodType);
        String normalizedMetric = normalizeMetric(metricType);
        String resolvedKey = (periodKey != null && !periodKey.trim().isEmpty())
                ? periodKey.trim() : LocalDate.now().toString();
        int safeLimit = normalizeLimit(limit);

        return rankMapper.findRankingSnapshots(normalizedPeriod, normalizedMetric, resolvedKey, safeLimit);
    }

    @Transactional
    public List<RankingSnapshotDto> refreshSnapshots(String periodType, String metricType, String periodKey, Integer limit) {
        String normalizedPeriod = normalizePeriod(periodType);
        String normalizedMetric = normalizeMetric(metricType);
        String resolvedKey = (periodKey != null && !periodKey.trim().isEmpty())
                ? periodKey.trim() : LocalDate.now().toString();
        int safeLimit = normalizeLimit(limit);

        List<RankingSnapshotDto> liveList = getLiveRanking(normalizedMetric, safeLimit);

        rankMapper.deleteRankingSnapshots(normalizedPeriod, normalizedMetric, resolvedKey);

        for (int i = 0; i < liveList.size(); i++) {
            RankingSnapshotDto src = liveList.get(i);
            RankingSnapshotDto snapshot = new RankingSnapshotDto();
            snapshot.setPeriodType(normalizedPeriod);
            snapshot.setMetricType(normalizedMetric);
            snapshot.setPeriodKey(resolvedKey);
            snapshot.setRankNo(i + 1);
            snapshot.setUserId(src.getUserId());
            snapshot.setScoreValue(src.getScoreValue() != null ? src.getScoreValue() : 0L);
            rankMapper.insertRankingSnapshot(snapshot);
        }

        return rankMapper.findRankingSnapshots(normalizedPeriod, normalizedMetric, resolvedKey, safeLimit);
    }

    private String normalizePeriod(String periodType) {
        if (periodType == null || periodType.trim().isEmpty()) {
            return "DAILY";
        }
        return periodType.trim().toUpperCase();
    }

    private String normalizeMetric(String metricType) {
        if (metricType == null || metricType.trim().isEmpty()) {
            return "BALANCE";
        }
        String upper = metricType.trim().toUpperCase();
        if ("CHIPS".equals(upper)) {
            return "BALANCE";
        }
        if (!"BALANCE".equals(upper) && !"PROFIT".equals(upper)
                && !"WAGERED".equals(upper) && !"WINS".equals(upper) && !"MAX_WIN".equals(upper)) {
            throw new IllegalArgumentException("지원하지 않는 metricType입니다. (BALANCE, PROFIT, WAGERED, WINS, MAX_WIN)");
        }
        return upper;
    }

    private int normalizeLimit(Integer limit) {
        if (limit == null || limit <= 0) {
            return 10;
        }
        return Math.min(limit, 100);
    }
}