package com.project.casino.service.game.blackjack;

import java.util.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.project.casino.dto.*;
import com.project.casino.mapper.*;
import com.project.casino.service.GameService;

@Service
public class BlackjackRoundStore {
    @Autowired private GameMapper mapper;
    @Autowired private ChipMapper chips;
    @Autowired private UserMapper users;
    @Autowired private GameService games;
    private final ObjectMapper json=new ObjectMapper();
    @Transactional public GameRoundDto start(Long roomId){return games.startRound("BLACKJACK",roomId);}
    public long balance(Long userId){UserDto user=users.findById(userId);return user==null?0:user.getChipBalance();}
    private String encode(Object value){try{return json.writeValueAsString(value);}catch(Exception e){throw new IllegalStateException("Cannot encode blackjack data",e);}}
    @SuppressWarnings("unchecked") private Map<String,Object> meta(BetDto bet){try{return bet.getBetMeta()==null?new LinkedHashMap<>():json.readValue(bet.getBetMeta(),Map.class);}catch(Exception e){throw new IllegalStateException("Invalid blackjack bet metadata",e);}}
    private void lock(Long roundId){GameRoundDto round=mapper.lockRoundById(roundId);if(round==null||!"BLACKJACK".equals(round.getGameCode())||!"BETTING".equals(round.getStatus()))throw new IllegalArgumentException("Blackjack round closed");}
    @Transactional public BetDto hold(Long roundId,Long userId,long amount,String handId,String operation){
        lock(roundId);
        for(BetDto b:mapper.findBetsByRoundId(roundId))if(userId.equals(b.getUserId())&&handId.equals(meta(b).get("handId"))){if(b.getBetAmount()!=amount||!operation.equals(meta(b).get("operation")))throw new IllegalArgumentException("Hand already funded");return b;}
        Map<String,Object> meta=new LinkedHashMap<>();meta.put("handId",handId);meta.put("operation",operation);
        BetDto bet=new BetDto();bet.setRoundId(roundId);bet.setUserId(userId);bet.setBetOption("HAND");bet.setBetAmount(amount);bet.setBetMeta(encode(meta));return games.placeBet(bet);
    }
    @Transactional public BetDto doubleStake(Long roundId,Long userId,Long betId,String operation){
        lock(roundId);BetDto bet=mapper.findBetById(betId);
        if(bet==null||!userId.equals(bet.getUserId())||!roundId.equals(bet.getRoundId())||!"PENDING".equals(bet.getStatus()))throw new IllegalArgumentException("Invalid active hand");
        Map<String,Object> meta=meta(bet);Object prior=meta.get("doubleOperation");if(prior!=null){if(!operation.equals(prior))throw new IllegalArgumentException("Already doubled");return bet;}
        long extra=bet.getBetAmount();if(chips.subtractChipBalance(userId,extra)!=1)throw new IllegalArgumentException("Not enough chips to double");
        long after=balance(userId);meta.put("doubleOperation",operation);
        if(mapper.updatePendingBetStake(betId,extra*2,encode(meta))!=1)throw new IllegalStateException("Cannot fund double");
        ChipTransactionDto tx=new ChipTransactionDto();tx.setUserId(userId);tx.setTxType("BET");tx.setAmount(-extra);tx.setBalanceBefore(after+extra);tx.setBalanceAfter(after);tx.setRefType("BET");tx.setRefId(betId);tx.setMemo("BLACKJACK DOUBLE");chips.insertChipTransaction(tx);return mapper.findBetById(betId);
    }
    @Transactional public BetDto addStake(Long roundId,Long userId,Long betId,long extra,String operation){
        lock(roundId);BetDto bet=mapper.findBetById(betId);
        if(bet==null||!userId.equals(bet.getUserId())||!roundId.equals(bet.getRoundId())||!"PENDING".equals(bet.getStatus()))throw new IllegalArgumentException("Invalid active hand");
        Map<String,Object> meta=meta(bet);Map<String,Object> additions=(Map<String,Object>)meta.computeIfAbsent("chipOperations",k->new LinkedHashMap<String,Object>());
        if(additions.containsKey(operation)){if(((Number)additions.get(operation)).longValue()!=extra)throw new IllegalArgumentException("Request amount changed");return bet;}
        if(extra<100||extra%100!=0||extra>100000-bet.getBetAmount())throw new IllegalArgumentException("Bet limit is 100000 chips");
        if(chips.subtractChipBalance(userId,extra)!=1)throw new IllegalArgumentException("Not enough chips");
        long after=balance(userId);additions.put(operation,extra);
        if(mapper.updatePendingBetStake(betId,bet.getBetAmount()+extra,encode(meta))!=1)throw new IllegalStateException("Cannot add chip");
        ChipTransactionDto tx=new ChipTransactionDto();tx.setUserId(userId);tx.setTxType("BET");tx.setAmount(-extra);tx.setBalanceBefore(after+extra);tx.setBalanceAfter(after);tx.setRefType("BET");tx.setRefId(betId);tx.setMemo("BLACKJACK CHIP");chips.insertChipTransaction(tx);return mapper.findBetById(betId);
    }
    @SuppressWarnings("unchecked") @Transactional public BetDto undoStake(Long roundId,Long userId,Long betId,long amount,String operation){
        lock(roundId);BetDto bet=mapper.findBetById(betId);
        if(bet==null||!userId.equals(bet.getUserId())||!roundId.equals(bet.getRoundId())||!"PENDING".equals(bet.getStatus()))throw new IllegalArgumentException("Invalid active hand");
        Map<String,Object> data=meta(bet);Map<String,Object> undos=(Map<String,Object>)data.computeIfAbsent("undoOperations",k->new LinkedHashMap<String,Object>());
        if(undos.containsKey(operation)){if(((Number)undos.get(operation)).longValue()!=amount)throw new IllegalArgumentException("Undo amount changed");return bet;}
        if(amount<100||amount>bet.getBetAmount()||amount%100!=0)throw new IllegalArgumentException("Invalid undo amount");
        undos.put(operation,amount);if(mapper.updatePendingBetStake(betId,bet.getBetAmount()-amount,encode(data))!=1)throw new IllegalStateException("Cannot undo chip");
        if(chips.addChipBalance(userId,amount)!=1)throw new IllegalStateException("Cannot refund chip");long after=balance(userId);
        ChipTransactionDto tx=new ChipTransactionDto();tx.setUserId(userId);tx.setTxType("REFUND");tx.setAmount(amount);tx.setBalanceBefore(after-amount);tx.setBalanceAfter(after);tx.setRefType("BET");tx.setRefId(betId);tx.setMemo("BLACKJACK UNDO CHIP");chips.insertChipTransaction(tx);return mapper.findBetById(betId);
    }
    @Transactional public void settle(Long roundId,Map<Long,Long> payouts,Map<String,Object> result){
        GameRoundDto round=mapper.lockRoundById(roundId);if("SETTLED".equals(round.getStatus())||"CANCELLED".equals(round.getStatus()))return;
        for(BetDto bet:mapper.findPendingBetsByRoundId(roundId)){
            if(bet.getBetAmount()==0){mapper.updateBetSettlement(bet.getBetId(),0L,0L,"REFUNDED");continue;}
            if(!payouts.containsKey(bet.getBetId()))throw new IllegalStateException("Missing hand payout");long payout=payouts.get(bet.getBetId());
            games.settleBet(bet.getBetId(),payout,payout==bet.getBetAmount()?"PUSH":payout>0?"WON":"LOST",null);
        }mapper.settleRound(roundId,"SETTLED",encode(result));
    }
    @Transactional public void cancel(Long roundId,String reason){
        GameRoundDto round=mapper.lockRoundById(roundId);if(round==null||"SETTLED".equals(round.getStatus())||"CANCELLED".equals(round.getStatus()))return;
        for(BetDto bet:mapper.findPendingBetsByRoundId(roundId)){if(bet.getBetAmount()==0)mapper.updateBetSettlement(bet.getBetId(),0L,0L,"REFUNDED");else games.settleBet(bet.getBetId(),bet.getBetAmount(),"REFUNDED",null);}
        Map<String,Object> result=new LinkedHashMap<>();result.put("cancelled",true);result.put("reason",reason);mapper.settleRound(roundId,"CANCELLED",encode(result));
    }
    @Transactional public void recover(Long roomId){GameRoundDto latest=mapper.findLatestRoundByRoomId(roomId);if(latest!=null&&"BLACKJACK".equals(latest.getGameCode()))cancel(latest.getRoundId(),"server_restart");}
    public List<GameRoundDto> history(Long roomId){return mapper.findRecentSettledRoundsByRoomId(roomId,12);}
}
