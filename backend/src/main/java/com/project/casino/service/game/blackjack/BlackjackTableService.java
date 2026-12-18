package com.project.casino.service.game.blackjack;

import java.util.*;
import java.util.concurrent.*;
import java.util.function.LongSupplier;
import org.springframework.beans.factory.InitializingBean;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import com.project.casino.dto.*;
import com.project.casino.mapper.RoomMapper;
import com.project.casino.service.RoomService;

/** Authoritative shared tables in this application process; restart recovery refunds pending stakes. */
@Service
public class BlackjackTableService implements InitializingBean,DisposableBean {
    @Autowired private BlackjackRoundStore store;
    @Autowired private RoomMapper rooms;
    @Autowired private RoomService roomService;
    private final Map<Long,Table> tables=new ConcurrentHashMap<>();
    private final Object provisionLock=new Object();
    private static final Logger LOG=LoggerFactory.getLogger(BlackjackTableService.class);
    private ScheduledExecutorService timer;
    private LongSupplier clock=System::currentTimeMillis;
    public BlackjackTableService(){}
    BlackjackTableService(BlackjackRoundStore s,RoomMapper r,LongSupplier c){store=s;rooms=r;clock=c;}
    static final class Hand {
        final String id;final List<String> cards=new ArrayList<>();BetDto bet;
        boolean split,splitAces,opened,doubled;String status="PLAYING";long payout;
        int pendingHit = -1;
        Hand(String id,BetDto bet){this.id=id;this.bet=bet;}
    }
    static final class Player {
        final Long id;final int seat;final String name;final List<Hand> hands=new ArrayList<>();final List<Long> chips=new ArrayList<>();
        Player(Long id,int seat,String name){this.id=id;this.seat=seat;this.name=name;}
    }
    static final class Table {
        final Long roomId;final BlackjackShoe shoe=new BlackjackShoe();
        final Map<Long,Long> seen=new HashMap<>();final Map<Long,Integer> seats=new HashMap<>();final Map<Long,String> names=new HashMap<>();
        final Set<Long> confirmed=new HashSet<>();final Set<Long> eligible=new HashSet<>();final List<Player> players=new ArrayList<>();final List<String> dealer=new ArrayList<>(),used=new ArrayList<>();
        final Map<String,String> operations=new HashMap<>();
        GameRoundDto round;String phase="WAITING",activeHand;Long activeUser;long started,deadline,turnVersion,lastError;boolean first=true;Map<String,Object> result;
        Table(Long id){roomId=id;}
    }
    static Map<String,Object> row(Object... values){Map<String,Object> map=new LinkedHashMap<>();for(int i=0;i<values.length;i+=2)map.put((String)values[i],values[i+1]);return map;}
    @Override public void afterPropertiesSet(){timer=Executors.newSingleThreadScheduledExecutor(r->{Thread t=new Thread(r,"blackjack-table-clock");t.setDaemon(true);return t;});timer.scheduleWithFixedDelay(()->{for(Table t:tables.values())synchronized(t){try{advance(t,clock.getAsLong());}catch(Exception e){if(clock.getAsLong()-t.lastError>5000){t.lastError=clock.getAsLong();LOG.error("Blackjack round temporarily blocked in room {}",t.roomId,e);}}}},250,250,TimeUnit.MILLISECONDS);}
    @Override public void destroy(){if(timer!=null)timer.shutdownNow();}
    private Table table(Long roomId,Long userId){
        RoomDto room=rooms.findRoomById(roomId);if(room==null||!"BLACKJACK".equals(room.getGameCode())||"CLOSED".equals(room.getStatus()))throw new IllegalArgumentException("Blackjack room unavailable");
        RoomParticipantDto member=rooms.findActiveParticipant(roomId,userId);if(member==null)throw new SecurityException("Join the blackjack room first");
        Table t=tables.computeIfAbsent(roomId,id->{store.recover(id);return new Table(id);});synchronized(t){t.names.put(userId,member.getNickname()==null?"PLAYER":member.getNickname());}return t;
    }
    public RoomDto join(Long userId,Integer preferred){
        if(preferred!=null&&(preferred<1||preferred>6))throw new IllegalArgumentException("Seat must be 1 through 6");
        synchronized(provisionLock){RoomDto room=null;
            for(RoomDto candidate:rooms.findRooms("BLACKJACK","OPEN")){
                if(!"Aureum BLACKJACK Shared Table".equals(candidate.getRoomName())||!Integer.valueOf(0).equals(candidate.getIsPrivate())||!Integer.valueOf(6).equals(candidate.getMaxPlayers()))continue;
                Table existing=tables.get(candidate.getRoomId());boolean reserved=false;if(existing!=null)synchronized(existing){reserved=existing.seats.size()>=6&&!existing.seats.containsKey(userId);}
                if(!reserved&&(rooms.findActiveParticipant(candidate.getRoomId(),userId)!=null||rooms.countActiveParticipants(candidate.getRoomId())<6)){room=candidate;break;}
            }
            if(room==null){RoomDto request=new RoomDto();request.setGameCode("BLACKJACK");request.setHostUserId(userId);request.setRoomName("Aureum BLACKJACK Shared Table");request.setMaxPlayers(6);room=roomService.createRoom(request);}
            RoomParticipantDto membership=rooms.findActiveParticipant(room.getRoomId(),userId);Integer chosen=preferred;
            Table existing=tables.get(room.getRoomId());Integer reserved=null;if(existing!=null)synchronized(existing){reserved=existing.seats.get(userId);}
            if(reserved!=null)chosen=reserved;
            else{
                Set<Integer> occupied=new HashSet<>();for(RoomParticipantDto p:rooms.findParticipantsByRoomId(room.getRoomId()))if(!userId.equals(p.getUserId())&&Integer.valueOf(1).equals(p.getIsActive())&&p.getSeatNo()!=null)occupied.add(p.getSeatNo());
                if(existing!=null)synchronized(existing){for(Map.Entry<Long,Integer> e:existing.seats.entrySet())if(!userId.equals(e.getKey()))occupied.add(e.getValue());}
                if(chosen==null&&membership!=null)chosen=membership.getSeatNo();
                if(chosen==null||chosen<1||chosen>6||occupied.contains(chosen)){chosen=null;for(int n:new int[]{3,4,2,5,1,6})if(!occupied.contains(n)){chosen=n;break;}}
                if(chosen==null)throw new IllegalStateException("Table seats are reserved until this round finishes");
            }
            if(membership==null)roomService.joinRoom(room.getRoomId(),userId,chosen,null);
            else if(!chosen.equals(membership.getSeatNo())&&rooms.updateActiveSeat(room.getRoomId(),userId,chosen)<1)throw new IllegalStateException("Cannot persist blackjack seat");
            Table t=table(room.getRoomId(),userId);synchronized(t){seat(t,userId,chosen);t.seen.put(userId,clock.getAsLong());if("SHUFFLING".equals(t.phase)||"BETTING".equals(t.phase))t.eligible.add(userId);advance(t,clock.getAsLong());}return room;
        }
    }
    private void seat(Table t,Long user,Integer preferred){if(t.seats.containsKey(user))return;if(preferred!=null&&!t.seats.containsValue(preferred)){t.seats.put(user,preferred);return;}for(int s:new int[]{3,4,2,5,1,6})if(!t.seats.containsValue(s)){t.seats.put(user,s);return;}throw new IllegalStateException("Table seats are occupied");}
     // 관전 조회는 좌석, 참가 자격, 베팅 상태를 바꾸지 않는다.
    public List<Map<String, Object>> spectatorTables() {
        List<Map<String, Object>> result = new ArrayList<>();
        List<Table> ordered = new ArrayList<>(tables.values());
        ordered.sort(Comparator.comparing(t -> t.roomId));
        for (Table t : ordered) {
            synchronized (t) {
                if (t.round == null || "WAITING".equals(t.phase)) continue;
                List<String> names = new ArrayList<>();
                t.seats.entrySet().stream()
                    .sorted(Map.Entry.comparingByValue())
                    .forEach(entry -> names.add(t.names.getOrDefault(entry.getKey(), "PLAYER")));
                result.add(row("roomId", t.roomId, "names", names));
            }
        }
        return result;
    }

    public Map<String, Object> spectatorState(Long roomId) {
        Table t = tables.get(roomId);
        if (t == null) return row("phase", "WAITING", "roomId", roomId);
        synchronized (t) {
            if (t.round == null || "WAITING".equals(t.phase))
                return row("phase", "WAITING", "roomId", roomId);
            List<Map<String, Object>> seats = new ArrayList<>();
            for (Map.Entry<Long, Integer> member : t.seats.entrySet()) {
                Player p = player(t, member.getKey());
                List<Map<String, Object>> hands = new ArrayList<>();
                if (p != null) {
                    for (int i = 0; i < p.hands.size(); i++) {
                        Hand h = p.hands.get(i);
                        if (h.bet.getBetAmount() > 0)
                            hands.add(handView(t, p, h, null, i));
                    }
                }
                seats.add(row("seatNo", member.getValue(), "nickname",
                    t.names.getOrDefault(member.getKey(), "PLAYER"), "hands", hands));
            }
            return row("roomId", roomId, "roundId", t.round.getRoundId(),
                "roundNo", t.round.getRoundNo(), "phase", t.phase,
                "activeSeat", t.seats.get(t.activeUser), "seats", seats,
                "dealerCards", spectatorDealerCards(t, clock.getAsLong()));
        }
    }

    private List<String> spectatorDealerCards(Table t, long now) {
        boolean revealed = "DEALER".equals(t.phase) || "RESULT".equals(t.phase);
        List<String> cards = new ArrayList<>();
        for (int i = 0; i < t.dealer.size(); i++) {
            if ("DEALING".equals(t.phase) &&
                now - t.started < (i + 1) * (t.players.size() + 1) * 260L) break;
            cards.add(i == 1 && !revealed ? null : t.dealer.get(i));
        }
        return cards;
    }
    public Map<String,Object> spectate() {
        List<Table> activeTables = new ArrayList<>(tables.values());
        activeTables.sort(Comparator.comparing(t -> t.roomId));
        for (Table t : activeTables) {
            synchronized (t) {
                if ("WAITING".equals(t.phase) || t.round == null) continue;
                long now = clock.getAsLong();
                boolean revealed = "DEALER".equals(t.phase) || "RESULT".equals(t.phase);
                List<String> cards = spectatorDealerCards(t, now);
                return row("phase", t.phase, "roundNo", t.round.getRoundNo(),
                    "participants", t.seen.size(), "activeSeat", t.seats.get(t.activeUser),
                    "remainingMs", t.deadline > 0 ? Math.max(0, t.deadline - now) : null,
                    "dealerCards", cards, "dealerScore", revealed && !cards.isEmpty() ? BlackjackRules.score(cards) : null,
                    "cancelled", "RESULT".equals(t.phase) && cards.isEmpty());
            }
        }
        return row("phase", "WAITING");
    }

    public Map<String,Object> state(Long roomId,Long user){Table t=table(roomId,user);synchronized(t){seat(t,user,null);t.seen.put(user,clock.getAsLong());if("SHUFFLING".equals(t.phase)||"BETTING".equals(t.phase))t.eligible.add(user);advance(t,clock.getAsLong());return snapshot(t,user);}}
    private String operation(Long user,String id){if(id==null||!id.matches("[A-Za-z0-9_-]{8,100}"))throw new IllegalArgumentException("Valid requestId required");return user+":"+id;}
    private void round(Table t,Long round){if(t.round==null||!t.round.getRoundId().equals(round))throw new IllegalArgumentException("Round changed; refresh the table");}
    private Player player(Table t,Long user){for(Player p:t.players)if(p.id.equals(user))return p;return null;}
    private Hand hand(Player p,String id){if(p!=null)for(Hand h:p.hands)if(h.id.equals(id))return h;return null;}
    public Map<String,Object> bet(Long roomId,Long user,Long round,long amount,String requestId){Table t=table(roomId,user);synchronized(t){
        t.seen.put(user,clock.getAsLong());advance(t,clock.getAsLong());round(t,round);String key=operation(user,requestId),fingerprint="BET:"+amount;
        if(t.operations.containsKey(key)){if(!fingerprint.equals(t.operations.get(key)))throw new IllegalArgumentException("Request reused with different data");return snapshot(t,user);}
        if(!"BETTING".equals(t.phase)||!t.eligible.contains(user))throw new IllegalArgumentException("Betting is closed for this player");
        if(amount<100||amount%100!=0||amount>100000)throw new IllegalArgumentException("Bet must use units of 100");
        Player p=player(t,user);if(p==null){String handId=user+"-0";BetDto bet=store.hold(round,user,amount,handId,key);p=new Player(user,t.seats.get(user),t.names.get(user));p.hands.add(new Hand(handId,bet));t.players.add(p);t.players.sort(Comparator.comparingInt(a->a.seat));}else{Hand h=p.hands.get(0);h.bet=store.addStake(round,user,h.bet.getBetId(),amount,key);}p.chips.add(amount);t.confirmed.remove(user);t.operations.put(key,fingerprint);return snapshot(t,user);
    }}
    public Map<String,Object> undo(Long roomId,Long user,Long round,String requestId){Table t=table(roomId,user);synchronized(t){
        t.seen.put(user,clock.getAsLong());advance(t,clock.getAsLong());round(t,round);String key=operation(user,requestId);
        if(t.operations.containsKey(key)){if(!"UNDO".equals(t.operations.get(key)))throw new IllegalArgumentException("Request changed");return snapshot(t,user);}
        Player p=player(t,user);if(!"BETTING".equals(t.phase)||p==null||p.chips.isEmpty())throw new IllegalArgumentException("No chip to undo during betting");
        Hand h=p.hands.get(0);long amount=p.chips.get(p.chips.size()-1);h.bet=store.undoStake(round,user,h.bet.getBetId(),amount,key);p.chips.remove(p.chips.size()-1);t.confirmed.remove(user);t.operations.put(key,"UNDO");return snapshot(t,user);
    }}
    public Map<String,Object> confirm(Long roomId,Long user,Long round,String requestId){Table t=table(roomId,user);synchronized(t){
        t.seen.put(user,clock.getAsLong());advance(t,clock.getAsLong());round(t,round);String key=operation(user,requestId);
        if(t.operations.containsKey(key)){if(!"CONFIRM".equals(t.operations.get(key)))throw new IllegalArgumentException("Request changed");return snapshot(t,user);}
        if(!"BETTING".equals(t.phase)||player(t,user)==null||player(t,user).hands.get(0).bet.getBetAmount()==0)throw new IllegalArgumentException("Place chips before confirming");
        t.confirmed.add(user);t.operations.put(key,"CONFIRM");advance(t,clock.getAsLong());return snapshot(t,user);
    }}
    public Map<String,Object> action(Long roomId,Long user,Long round,String handId,String action,long turnVersion,String requestId){Table t=table(roomId,user);synchronized(t){
        t.seen.put(user,clock.getAsLong());advance(t,clock.getAsLong());round(t,round);String key=operation(user,requestId),fingerprint=action+":"+handId+":"+turnVersion;
        if(t.operations.containsKey(key)){if(!fingerprint.equals(t.operations.get(key)))throw new IllegalArgumentException("Request reused with different data");return snapshot(t,user);}
        Player p=player(t,user);Hand h=hand(p,handId);if(h==null||!"PLAYER_TURNS".equals(t.phase))throw new IllegalArgumentException("Hand is not accepting actions");long now=clock.getAsLong();
        if("OPEN".equals(action)){
            if(h.pendingHit >= 0){
                if(!user.equals(t.activeUser)||!h.id.equals(t.activeHand)||turnVersion!=t.turnVersion)
                    throw new IllegalArgumentException("Wait for your current hand and turn");
                h.pendingHit = -1;
                finishScore(h);
                if("PLAYING".equals(h.status)) t.turnVersion++;
                else next(t,now);
            } else if(!h.opened){h.opened=true;if(user.equals(t.activeUser)&&h.id.equals(t.activeHand)){t.deadline=0;t.turnVersion++;}}
        }else{
            if(!user.equals(t.activeUser)||!h.id.equals(t.activeHand)||turnVersion!=t.turnVersion||!h.opened||h.pendingHit>=0||!"PLAYING".equals(h.status))throw new IllegalArgumentException("Wait for your current hand and turn");
            if("HIT".equals(action)){
                h.cards.add(draw(t));
                h.pendingHit = h.cards.size() - 1;
                t.turnVersion++;
                t.deadline = 0;
            }
            else if("STAND".equals(action)){h.status="STOOD";next(t,now);}
            else if("DOUBLE".equals(action)){
                if(h.cards.size()!=2||h.doubled||h.splitAces)throw new IllegalArgumentException("Double is unavailable");
                h.bet=store.doubleStake(round,user,h.bet.getBetId(),key);h.doubled=true;h.cards.add(draw(t));finishScore(h);if("PLAYING".equals(h.status))h.status="STOOD";next(t,now);
            }else if("SPLIT".equals(action)){
                if(p.hands.size()!=1||h.split||!BlackjackRules.pair(h.cards))throw new IllegalArgumentException("Split is unavailable");
                Hand second=new Hand(user+"-1",store.hold(round,user,h.bet.getBetAmount(),user+"-1",key));second.cards.add(h.cards.remove(1));h.split=second.split=true;h.opened=second.opened=true;
                h.splitAces=second.splitAces=BlackjackRules.rank(h.cards.get(0))==14;h.cards.add(draw(t));second.cards.add(draw(t));p.hands.add(second);
                finishScore(h);finishScore(second);if(h.splitAces)h.status=second.status="STOOD";next(t,now);
            }else throw new IllegalArgumentException("Unknown blackjack action");
        }
        t.operations.put(key,fingerprint);return snapshot(t,user);
    }}
    private void finishAbandonedHand(Hand h) {
        h.pendingHit = -1;
        finishScore(h);
        if ("PLAYING".equals(h.status)) h.status = "STOOD";
    }
    private void finishScore(Hand h){int score=BlackjackRules.score(h.cards);if(score>21)h.status="BUST";else if(score==21)h.status="STOOD";}
    public void leave(Long roomId,Long user){Table t=tables.get(roomId);if(t!=null)synchronized(t){t.seen.remove(user);Player p=player(t,user);if(p!=null)for(Hand h:p.hands)if("PLAYING".equals(h.status)){h.opened=true;finishAbandonedHand(h);}if(user.equals(t.activeUser))next(t,clock.getAsLong());if(p==null)t.seats.remove(user);}if(rooms.findActiveParticipant(roomId,user)!=null)roomService.leaveRoom(roomId,user);}
    private void phase(Table t,String phase,long now,long duration){t.phase=phase;t.started=now;t.deadline=now+duration;t.turnVersion++;}
    private String draw(Table t){String c=t.shoe.draw();t.used.add(c);return c;}
    private void begin(Table t,long now){
        t.seats.keySet().retainAll(t.seen.keySet());t.players.clear();t.dealer.clear();t.used.clear();t.operations.clear();t.confirmed.clear();t.eligible.clear();t.eligible.addAll(t.seen.keySet());t.result=null;t.activeHand=null;t.activeUser=null;
        t.round=store.start(t.roomId);boolean shuffle=t.first||t.shoe.beginRound();t.first=false;phase(t,shuffle?"SHUFFLING":"BETTING",now,shuffle?2500:25000);
    }
    private void deal(Table t,long now){t.players.removeIf(p->p.hands.get(0).bet.getBetAmount()==0);for(int i=0;i<2;i++){for(Player p:t.players)p.hands.get(0).cards.add(draw(t));t.dealer.add(draw(t));}for(Player p:t.players){Hand h=p.hands.get(0);if(BlackjackRules.natural(h.cards,false))h.status="NATURAL";}phase(t,"DEALING",now,(t.players.size()+1)*2*260+600);}
    private void next(Table t,long now){for(Player p:t.players)for(Hand h:p.hands)if("PLAYING".equals(h.status)){t.activeUser=p.id;t.activeHand=h.id;phase(t,"PLAYER_TURNS",now,0);t.deadline=0;return;}t.activeUser=null;t.activeHand=null;phase(t,"DEALER",now,1500);}
    private void settle(Table t,long now){Map<Long,Long> payouts=new LinkedHashMap<>();List<Object> results=new ArrayList<>();for(Player p:t.players)for(Hand h:p.hands){h.opened=true;h.payout=BlackjackRules.payout(h.cards,h.split,t.dealer,h.bet.getBetAmount());payouts.put(h.bet.getBetId(),h.payout);results.add(row("userId",p.id,"seatNo",p.seat,"handId",h.id,"cards",new ArrayList<>(h.cards),"score",BlackjackRules.score(h.cards),"wager",h.bet.getBetAmount(),"payout",h.payout,"netProfit",h.payout-h.bet.getBetAmount(),"natural",BlackjackRules.natural(h.cards,h.split)));}
        Map<String,Object> result=row("dealerCards",new ArrayList<>(t.dealer),"dealerScore",BlackjackRules.score(t.dealer),"hands",results);store.settle(t.round.getRoundId(),payouts,result);t.result=result;t.shoe.discard(t.used);phase(t,"RESULT",now,8000);
    }
    private boolean allActiveBettorsConfirmed(Table t) {
        boolean hasActiveBettor = false;
        for (Long user : t.seen.keySet()) {
            if (!t.eligible.contains(user)) continue;
            if (!t.confirmed.contains(user)) return false;
            hasActiveBettor = true;
        }
        return hasActiveBettor;
    }
    private void advance(Table t,long now){
        t.seen.entrySet().removeIf(e->now-e.getValue()>20000);
        if("WAITING".equals(t.phase)){if(!t.seen.isEmpty())begin(t,now);return;}
        if("SHUFFLING".equals(t.phase)&&now>=t.deadline){phase(t,"BETTING",now,25000);return;}
        if("BETTING".equals(t.phase)&&(now>=t.deadline||allActiveBettorsConfirmed(t))){
            if(t.players.stream().noneMatch(p->p.hands.get(0).bet.getBetAmount()>0)){store.cancel(t.round.getRoundId(),"no_bets");t.result=row("cancelled",true,"reason","no_bets");phase(t,"RESULT",now,3000);}else deal(t,now);return;
        }
        if("DEALING".equals(t.phase)&&now>=t.deadline){if(BlackjackRules.natural(t.dealer,false))phase(t,"DEALER",now,1500);else next(t,now);return;}
        if("PLAYER_TURNS".equals(t.phase)&&!t.seen.containsKey(t.activeUser)){Hand h=hand(player(t,t.activeUser),t.activeHand);if(h!=null){h.opened=true;finishAbandonedHand(h);}next(t,now);return;}
        if("DEALER".equals(t.phase)&&now>=t.deadline){boolean needsDraw=t.players.stream().flatMap(p->p.hands.stream()).anyMatch(h->BlackjackRules.score(h.cards)<=21&&!BlackjackRules.natural(h.cards,h.split));if(needsDraw&&!BlackjackRules.natural(t.dealer,false)&&BlackjackRules.score(t.dealer)<17){t.dealer.add(draw(t));t.deadline=now+1000;t.turnVersion++;}else settle(t,now);return;}
        if("RESULT".equals(t.phase)&&now>=t.deadline){if(t.seen.isEmpty()){t.phase="WAITING";t.players.clear();t.seats.clear();t.eligible.clear();}else begin(t,now);}
    }
    private Map<String,Object> handView(Table t,Player p,Hand h,Long viewer,int handIndex){
        boolean mine=p.id.equals(viewer),dealerPhase="DEALER".equals(t.phase)||"RESULT".equals(t.phase),dealing="DEALING".equals(t.phase);long elapsed=clock.getAsLong()-t.started;
        List<String> cards=new ArrayList<>();for(int i=0;i<h.cards.size();i++){
            boolean shown=dealerPhase||(i!=h.pendingHit&&(i!=1||h.opened||h.split));
            if(dealing){int playerIndex=t.players.indexOf(p);shown=i==0&&elapsed>=(playerIndex+1)*260;}
            cards.add(shown?h.cards.get(i):null);
        }
        boolean visible=cards.stream().noneMatch(Objects::isNull);Map<String,Object> map=row("id",h.id,"cards",cards,"opened",visible,"status",!visible&&"NATURAL".equals(h.status)?"READY":h.status,"score",visible?BlackjackRules.score(h.cards):null,"soft",visible&&BlackjackRules.soft(h.cards),"wager",h.bet.getBetAmount(),"split",h.split,"doubled",h.doubled,"active",h.id.equals(t.activeHand));
        int dealtCount=h.cards.size();if(dealing){dealtCount=0;for(int i=0;i<h.cards.size();i++)if(elapsed>=(i*(t.players.size()+1)+t.players.indexOf(p)+1)*260)dealtCount++;}map.put("dealtCount",dealtCount);
        if(mine){
            boolean canOpen = !visible && "PLAYER_TURNS".equals(t.phase);
            map.put("canOpen", canOpen);
            if(canOpen){
                int peekIndex = h.pendingHit >= 0 ? h.pendingHit : 1;
                map.put("peekIndex", peekIndex);
                map.put("peekCard", h.cards.get(peekIndex));
            }
        }if("RESULT".equals(t.phase)){map.put("payout",h.payout);map.put("netProfit",h.payout-h.bet.getBetAmount());}return map;
    }
    private Map<String,Object> snapshot(Table t,Long viewer){
        long now=clock.getAsLong(),balance=store.balance(viewer);List<Object> people=new ArrayList<>();Set<Long> ids=new LinkedHashSet<>(t.seats.keySet());for(Player p:t.players)ids.add(p.id);
        List<Long> sorted=new ArrayList<>(ids);sorted.sort(Comparator.comparingInt(id->t.seats.getOrDefault(id,9)));
        List<Object> myHands=new ArrayList<>();Player me=player(t,viewer);for(Long id:sorted){Player p=player(t,id);List<Object> hands=new ArrayList<>();if(p!=null&&p.hands.get(0).bet.getBetAmount()>0)for(int i=0;i<p.hands.size();i++)hands.add(handView(t,p,p.hands.get(i),viewer,i));if(id.equals(viewer))myHands=hands;people.add(row("seatNo",t.seats.getOrDefault(id,p==null?0:p.seat),"nickname",t.names.getOrDefault(id,p==null?"PLAYER":p.name),"self",id.equals(viewer),"connected",t.seen.containsKey(id),"confirmed",t.confirmed.contains(id),"eligible",t.eligible.contains(id),"hands",hands));}
        List<String> dealer=new ArrayList<>();boolean reveal="DEALER".equals(t.phase)||"RESULT".equals(t.phase);for(int i=0;i<t.dealer.size();i++){boolean visible=i!=1||reveal;if("DEALING".equals(t.phase))visible=i==0&&now-t.started>=(t.players.size()+1)*260;dealer.add(visible?t.dealer.get(i):null);}
        int dealerDealt=t.dealer.size();if("DEALING".equals(t.phase)){dealerDealt=0;for(int i=0;i<t.dealer.size();i++)if(now-t.started>=((i+1)*(t.players.size()+1))*260)dealerDealt++;}
        List<String> acknowledged=new ArrayList<>();String prefix=viewer+":";for(String key:t.operations.keySet())if(key.startsWith(prefix))acknowledged.add(key.substring(prefix.length()));
        List<String> actions=new ArrayList<>();Hand active=hand(me,t.activeHand);if("PLAYER_TURNS".equals(t.phase)&&viewer.equals(t.activeUser)&&active!=null&&active.opened&&active.pendingHit<0){actions.add("HIT");actions.add("STAND");if(active.cards.size()==2&&!active.splitAces&&balance>=active.bet.getBetAmount()){actions.add("DOUBLE");if(me.hands.size()==1&&!active.split&&BlackjackRules.pair(active.cards))actions.add("SPLIT");}}
        return row("roomId",t.roomId,"roundId",t.round==null?null:t.round.getRoundId(),"roundNo",t.round==null?0:t.round.getRoundNo(),"phase",t.phase,"phaseStartedAt",t.started,"deadline",t.deadline,"serverTime",now,"turnVersion",t.turnVersion,"activeSeat",t.activeUser==null?null:t.seats.get(t.activeUser),"activeHandId",t.activeHand,"mySeat",t.seats.get(viewer),"undoCount",me==null?0:me.chips.size(),"eligible",t.eligible.contains(viewer),"confirmed",t.confirmed.contains(viewer),"participants",people,"myHands",myHands,"allowedActions",actions,"dealerCards",dealer,"dealerDealtCount",dealerDealt,"acknowledgedRequests",acknowledged,"dealerScore",reveal?BlackjackRules.score(t.dealer):null,"result","RESULT".equals(t.phase)?t.result:null,"chipBalance",balance,"shoeRemaining",t.shoe.remaining(),"recentRounds",store.history(t.roomId));
    }
}
