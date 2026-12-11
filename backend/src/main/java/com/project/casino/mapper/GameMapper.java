package com.project.casino.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Param;

import com.project.casino.dto.BetDto;
import com.project.casino.dto.GameDto;
import com.project.casino.dto.GameRoundDto;

public interface GameMapper {
    List<GameDto> findActiveGames();
    
    GameRoundDto findLatestRoundByRoomId(@Param("roomId") Long roomId);

    List<GameRoundDto> findRecentSettledRoundsByRoomId(@Param("roomId") Long roomId,
                                                       @Param("limit") int limit);

    List<BetDto> findBetsByRoundId(@Param("roundId") Long roundId);

    GameDto findGameByCode(@Param("gameCode") String gameCode);

    int findNextRoundNo(@Param("roomId") Long roomId);

    int insertRound(GameRoundDto round);

    GameRoundDto findRoundById(@Param("roundId") Long roundId);

    GameRoundDto lockRoundById(@Param("roundId") Long roundId);

    int settleRound(@Param("roundId") Long roundId,
                    @Param("status") String status,
                    @Param("resultData") String resultData);

    int insertBet(BetDto bet);

    BetDto findBetById(@Param("betId") Long betId);

    List<BetDto> findBetsByUserId(@Param("userId") Long userId);

    List<BetDto> findPendingBetsByRoundId(@Param("roundId") Long roundId);

    int updatePendingBetStake(@Param("betId") Long betId, @Param("betAmount") long betAmount, @Param("betMeta") String betMeta);

    int updateBetSettlement(@Param("betId") Long betId,
                            @Param("payoutAmount") Long payoutAmount,
                            @Param("netProfit") Long netProfit,
                            @Param("status") String status);
}