package com.project.casino.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.casino.dto.BetDto;
import com.project.casino.dto.ChipTransactionDto;
import com.project.casino.dto.GameDto;
import com.project.casino.dto.GameRoundDto;
import com.project.casino.dto.RoomDto;
import com.project.casino.dto.UserDto;
import com.project.casino.dto.VipTierDto;
import com.project.casino.mapper.ChipMapper;
import com.project.casino.mapper.GameMapper;
import com.project.casino.mapper.RoomMapper;
import com.project.casino.mapper.UserMapper;

@Service
public class GameService {

    @Autowired
    private GameMapper gameMapper;

    @Autowired
    private ChipMapper chipMapper;

    @Autowired
    private UserMapper userMapper;

    @Autowired
    private RoomMapper roomMapper;

    @Autowired
    private RankService rankService;

    @Autowired
    private GameEngine gameEngine;

    public List<GameDto> getActiveGames() {
        return gameMapper.findActiveGames();
    }

    public GameRoundDto getRound(Long roundId) {
        GameRoundDto round = gameMapper.findRoundById(roundId);
        if (round == null) {
            throw new IllegalArgumentException("존재하지 않는 게임 라운드입니다.");
        }
        return round;
    }

    public List<BetDto> getUserBets(Long userId) {
        UserDto user = userMapper.findById(userId);
        if (user == null) {
            throw new IllegalArgumentException("존재하지 않는 회원입니다.");
        }
        return gameMapper.findBetsByUserId(userId);
    }

    @Transactional
    public GameRoundDto startRound(String gameCode, Long roomId) {
        if (roomId == null) {
            throw new IllegalArgumentException("방 ID(roomId)는 필수입니다.");
        }

        RoomDto room = roomMapper.findRoomById(roomId);
        if (room == null) {
            throw new IllegalArgumentException("존재하지 않는 방입니다.");
        }
        if ("CLOSED".equalsIgnoreCase(room.getStatus())) {
            throw new IllegalArgumentException("종료된 방에서는 라운드를 시작할 수 없습니다.");
        }

        String normalizedCode = (gameCode != null && !gameCode.trim().isEmpty())
                ? gameCode.trim().toUpperCase()
                : room.getGameCode();

        if (!room.getGameCode().equalsIgnoreCase(normalizedCode)) {
            throw new IllegalArgumentException("해당 방은 " + room.getGameCode() + " 전용 테이블입니다.");
        }

        GameDto game = gameMapper.findGameByCode(normalizedCode);
        if (game == null || game.getIsActive() == null || game.getIsActive() != 1) {
            throw new IllegalArgumentException("이용할 수 없는 게임입니다.");
        }

        int nextRoundNo = gameMapper.findNextRoundNo(roomId);
        GameRoundDto round = new GameRoundDto();
        round.setRoomId(roomId);
        round.setGameCode(normalizedCode);
        round.setRoundNo(nextRoundNo);
        round.setStatus("BETTING");

        gameMapper.insertRound(round);
        return gameMapper.findRoundById(round.getRoundId());
    }

    @Transactional
    public BetDto placeBet(BetDto req) {
        if (req == null || req.getRoundId() == null || req.getUserId() == null || req.getBetAmount() == null) {
            throw new IllegalArgumentException("라운드 ID, 회원 ID, 베팅 금액은 필수입니다.");
        }
        if (req.getBetAmount() <= 0) {
            throw new IllegalArgumentException("베팅 금액은 1 이상의 정수여야 합니다.");
        }

        GameRoundDto round = getRound(req.getRoundId());
        if (!"BETTING".equalsIgnoreCase(round.getStatus())) {
            throw new IllegalArgumentException("베팅 가능 상태의 라운드가 아닙니다.");
        }

        String normalizedOption = gameEngine.validateAndNormalizeBetOption(round.getGameCode(), req.getBetOption());

        UserDto beforeUser = userMapper.findById(req.getUserId());
        if (beforeUser == null) {
            throw new IllegalArgumentException("존재하지 않는 회원입니다.");
        }

        RoomDto room = roomMapper.findRoomById(round.getRoomId());
        GameDto game = gameMapper.findGameByCode(round.getGameCode());

        Long baseMinBet = (room != null && room.getMinBet() != null)
                ? room.getMinBet() : (game != null ? game.getDefaultMinBet() : null);
        Long baseMaxBet = (room != null && room.getMaxBet() != null)
                ? room.getMaxBet() : (game != null ? game.getDefaultMaxBet() : null);

        if (baseMinBet != null && req.getBetAmount() < baseMinBet) {
            throw new IllegalArgumentException("최소 베팅 금액(" + baseMinBet + ") 이상이어야 합니다.");
        }
        if (baseMaxBet != null) {
            long maxBetLimit = effectiveBetLimit(baseMaxBet, beforeUser);
            if (req.getBetAmount() > maxBetLimit) {
                throw new IllegalArgumentException("최대 베팅 금액(" + maxBetLimit + ") 이하여야 합니다.");
            }
        }

        Long balanceBefore = beforeUser.getChipBalance();
        int subtracted = chipMapper.subtractChipBalance(req.getUserId(), req.getBetAmount());
        if (subtracted == 0) {
            throw new IllegalArgumentException("보유 칩이 부족합니다.");
        }

        UserDto afterUser = userMapper.findById(req.getUserId());

        BetDto bet = new BetDto();
        bet.setRoundId(req.getRoundId());
        bet.setUserId(req.getUserId());
        bet.setBetOption(normalizedOption);
        bet.setBetMeta(req.getBetMeta());
        bet.setBetAmount(req.getBetAmount());
        bet.setPayoutAmount(0L);
        bet.setNetProfit(-req.getBetAmount());
        bet.setStatus("PENDING");

        gameMapper.insertBet(bet);

        ChipTransactionDto tx = new ChipTransactionDto();
        tx.setUserId(req.getUserId());
        tx.setTxType("BET");
        tx.setAmount(-req.getBetAmount());
        tx.setBalanceBefore(balanceBefore);
        tx.setBalanceAfter(afterUser.getChipBalance());
        tx.setRefType("BET");
        tx.setRefId(bet.getBetId());
        tx.setMemo(round.getGameCode() + " 라운드 #" + round.getRoundNo() + " 베팅 (" + normalizedOption + ")");
        chipMapper.insertChipTransaction(tx);

        return gameMapper.findBetById(bet.getBetId());
    }

    @Transactional
    public BetDto settleBet(Long betId, Long payoutAmount, String status, String resultData) {
        if (betId == null || payoutAmount == null || payoutAmount < 0) {
            throw new IllegalArgumentException("베팅 ID와 지급 금액(0 이상)은 필수입니다.");
        }

        BetDto bet = gameMapper.findBetById(betId);
        if (bet == null) {
            throw new IllegalArgumentException("존재하지 않는 베팅 내역입니다.");
        }
        if (!"PENDING".equalsIgnoreCase(bet.getStatus())) {
            throw new IllegalArgumentException("이미 정산되었거나 처리할 수 없는 베팅입니다.");
        }

        GameRoundDto round = getRound(bet.getRoundId());
        String finalStatus = (status != null && !status.trim().isEmpty())
                ? status.trim().toUpperCase()
                : (payoutAmount > 0 ? "WON" : "LOST");

        BetDto settled = applyBetSettlement(bet, round, payoutAmount, finalStatus);

        if (resultData != null && !resultData.trim().isEmpty()) {
            gameMapper.settleRound(round.getRoundId(), "SETTLED", resultData.trim());
        }

        return settled;
    }

    @Transactional
    public Map<String, Object> resolveRound(Long roundId) {
        return resolveRound(roundId, null);
    }

    private Map<String, Object> resolveRound(Long roundId, String slotMachineId) {
        if (roundId == null) {
            throw new IllegalArgumentException("라운드 ID는 필수입니다.");
        }

        GameRoundDto round = getRound(roundId);
        if (!"BETTING".equalsIgnoreCase(round.getStatus()) && !"DEALING".equalsIgnoreCase(round.getStatus())) {
            throw new IllegalArgumentException("이미 정산되었거나 종료된 라운드입니다.");
        }

        GameEngine.RoundOutcome outcome = gameEngine.generateRoundOutcome(round.getGameCode(), slotMachineId);
        gameMapper.settleRound(roundId, "SETTLED", outcome.getResultJson());

        List<BetDto> pendingBets = gameMapper.findPendingBetsByRoundId(roundId);
        List<BetDto> settledBets = new ArrayList<>();

        for (BetDto bet : pendingBets) {
            GameEngine.BetSettlement settlement = gameEngine.evaluateBet(
                    round.getGameCode(), bet.getBetOption(), bet.getBetAmount(), outcome);
            BetDto settled = applyBetSettlement(bet, round, settlement.getPayoutAmount(), settlement.getStatus());
            settledBets.add(settled);
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("round", gameMapper.findRoundById(roundId));
        response.put("result", outcome.getResultMap());
        response.put("settledCount", settledBets.size());
        response.put("settledBets", settledBets);
        if (settledBets.size() == 1 && "SLOT".equals(round.getGameCode())
                && outcome.getResultMap().containsKey("variant")) {
            response.put("bet", settledBets.get(0));
        }
        return response;
    }

    @Transactional
    public Map<String, Object> playInstant(Long roomId, String gameCode, Long userId,
                                           String betOption, Long betAmount, String betMeta) {
        return playInstant(roomId, gameCode, userId, betOption, betAmount, betMeta, null);
    }

    @Transactional
    public Map<String, Object> playInstant(Long roomId, String gameCode, Long userId,
                                           String betOption, Long betAmount, String betMeta,
                                           String slotMachineId) {
        GameRoundDto round = startRound(gameCode, roomId);

        BetDto betReq = new BetDto();
        betReq.setRoundId(round.getRoundId());
        betReq.setUserId(userId);
        betReq.setBetOption(betOption);
        betReq.setBetMeta(betMeta);
        betReq.setBetAmount(betAmount);
        placeBet(betReq);

        Map<String, Object> resolved = resolveRound(round.getRoundId(), slotMachineId);
        resolved.put("user", userMapper.findById(userId));
        return resolved;
    }

    private long effectiveBetLimit(long baseMaxBet, UserDto user) {
        int level = user.getVipTierLevel() != null ? user.getVipTierLevel() : 1;
        VipTierDto tier = userMapper.findVipTierByLevel(level);
        return tier != null && tier.getBetLimitMultiplier() != null
                ? BigDecimal.valueOf(baseMaxBet).multiply(tier.getBetLimitMultiplier()).longValue()
                : baseMaxBet;
    }

    @Transactional
    public Map<String, Object> playRouletteDraft(Long roomId, Long userId, List<BetDto> bets) {
        if (roomId == null || bets.isEmpty() || bets.size() > 46) {
            throw new IllegalArgumentException("룰렛 베팅을 확인해주세요.");
        }
        RoomDto room = roomMapper.findRoomById(roomId);
        if (room == null || !"ROULETTE".equals(room.getGameCode())) {
            throw new IllegalArgumentException("룰렛 방을 찾을 수 없습니다.");
        }
        UserDto user = userMapper.findById(userId);
        if (user == null) throw new IllegalArgumentException("회원을 찾을 수 없습니다.");
        GameDto game = gameMapper.findGameByCode("ROULETTE");
        Long baseMax = room.getMaxBet() != null ? room.getMaxBet() : game.getDefaultMaxBet();
        long limit = baseMax == null ? 100000L : Math.min(100000L, effectiveBetLimit(baseMax, user));
        long total = 0;
        Set<String> options = new HashSet<>();
        for (BetDto bet : bets) {
            String option = gameEngine.validateAndNormalizeBetOption("ROULETTE", bet.getBetOption());
            Long amount = bet.getBetAmount();
            if (!options.add(option) || amount == null || amount <= 0 || amount > limit - total) {
                throw new IllegalArgumentException("룰렛 베팅 금액 또는 최대 한도를 확인해주세요.");
            }
            total += amount;
        }
        if (total > user.getChipBalance()) throw new IllegalArgumentException("보유 칩이 부족합니다.");

        GameRoundDto round = startRound("ROULETTE", roomId);
        for (BetDto bet : bets) {
            bet.setRoundId(round.getRoundId());
            bet.setUserId(userId);
            placeBet(bet);
        }
        Map<String, Object> result = resolveRound(round.getRoundId());
        result.put("user", userMapper.findById(userId));
        return result;
    }

    private BetDto applyBetSettlement(BetDto bet, GameRoundDto round, long payoutAmount, String finalStatus) {
        if (payoutAmount > 0) {
            UserDto beforeUser = userMapper.findById(bet.getUserId());
            if (beforeUser == null) {
                throw new IllegalArgumentException("존재하지 않는 회원입니다.");
            }
            Long balanceBefore = beforeUser.getChipBalance();

            chipMapper.addChipBalance(bet.getUserId(), payoutAmount);
            UserDto afterUser = userMapper.findById(bet.getUserId());

            boolean isRefund = "REFUNDED".equalsIgnoreCase(finalStatus) || "PUSH".equalsIgnoreCase(finalStatus);
            ChipTransactionDto tx = new ChipTransactionDto();
            tx.setUserId(bet.getUserId());
            tx.setTxType(isRefund ? "REFUND" : "WIN");
            tx.setAmount(payoutAmount);
            tx.setBalanceBefore(balanceBefore);
            tx.setBalanceAfter(afterUser.getChipBalance());
            tx.setRefType("BET");
            tx.setRefId(bet.getBetId());
            tx.setMemo(round.getGameCode() + " 라운드 #" + round.getRoundNo()
                    + (isRefund ? " 베팅 환불" : " 당첨 지급"));
            chipMapper.insertChipTransaction(tx);
        }

        long netProfit = payoutAmount - bet.getBetAmount();
        gameMapper.updateBetSettlement(bet.getBetId(), payoutAmount, netProfit, finalStatus);

        if ("WON".equalsIgnoreCase(finalStatus)
                || "LOST".equalsIgnoreCase(finalStatus)
                || "PUSH".equalsIgnoreCase(finalStatus)) {
            if (round != null && round.getGameCode() != null) {
                boolean isWin = "WON".equalsIgnoreCase(finalStatus);
                long safePayout = payoutAmount > 0 ? payoutAmount : 0L;
                rankService.recordGameStat(
                        bet.getUserId(),
                        round.getGameCode(),
                        bet.getBetAmount(),
                        safePayout,
                        isWin
                );
            }
        }

        return gameMapper.findBetById(bet.getBetId());
    }
}