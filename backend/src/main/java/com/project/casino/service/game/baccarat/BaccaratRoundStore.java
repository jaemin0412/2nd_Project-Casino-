package com.project.casino.service.game.baccarat;

import java.util.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.project.casino.dto.*;
import com.project.casino.mapper.GameMapper;
import com.project.casino.service.GameEngine;
import com.project.casino.service.GameService;

/** Database operations are one transaction each, called through a Spring proxy. */
@Service
public class BaccaratRoundStore {
    @Autowired private GameService games;
    @Autowired private GameMapper mapper;
    @Autowired private GameEngine engine;
    private final ObjectMapper json=new ObjectMapper();

    @Transactional
    public GameRoundDto start(Long roomId) { return games.startRound("BACCARAT",roomId); }

    @Transactional
    public BetDto bet(Long roundId,Long userId,String option,long amount) {
        GameRoundDto locked=mapper.lockRoundById(roundId);
        if(locked==null||!"BETTING".equals(locked.getStatus()))throw new IllegalArgumentException("Betting is closed");
        for(BetDto prior:mapper.findBetsByRoundId(roundId))if(userId.equals(prior.getUserId())) {
            if(prior.getBetAmount()!=amount||!prior.getBetOption().equals(option))throw new IllegalArgumentException("Bet already confirmed");
            return prior;
        }
        BetDto request=new BetDto();request.setRoundId(roundId);request.setUserId(userId);
        request.setBetOption(option);request.setBetAmount(amount);return games.placeBet(request);
    }

    @Transactional
    public List<BetDto> settle(Long roundId,Map<String,Object> result) {
        if("SETTLED".equals(mapper.lockRoundById(roundId).getStatus()))return mapper.findBetsByRoundId(roundId);
        final String encoded;
        try { encoded=json.writeValueAsString(result); }catch(Exception e){throw new IllegalStateException("Cannot encode round",e);}
        GameEngine.RoundOutcome outcome=new GameEngine.RoundOutcome("BACCARAT",result,encoded);
        for(BetDto bet:mapper.findPendingBetsByRoundId(roundId)) {
            GameEngine.BetSettlement payout=engine.evaluateBet("BACCARAT",bet.getBetOption(),bet.getBetAmount(),outcome);
            games.settleBet(bet.getBetId(),payout.getPayoutAmount(),payout.getStatus(),null);
        }
        mapper.settleRound(roundId,"SETTLED",encoded);
        return mapper.findBetsByRoundId(roundId);
    }

    /** Recover a round interrupted by a server restart rather than abandoning deducted chips. */
    @Transactional
    public void recover(Long roomId) {
        GameRoundDto latest=mapper.findLatestRoundByRoomId(roomId);
        if(latest==null)return;
        latest=mapper.lockRoundById(latest.getRoundId());
        if("SETTLED".equals(latest.getStatus()))return;
        for(BetDto bet:mapper.findPendingBetsByRoundId(latest.getRoundId()))
            games.settleBet(bet.getBetId(),bet.getBetAmount(),"PUSH",null);
        mapper.settleRound(latest.getRoundId(),"SETTLED","{\"cancelled\":true,\"reason\":\"server_restart\"}");
    }
    public List<GameRoundDto> history(Long roomId){return mapper.findRecentSettledRoundsByRoomId(roomId,48);}
}
