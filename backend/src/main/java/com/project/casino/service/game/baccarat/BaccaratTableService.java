package com.project.casino.service.game.baccarat;

import java.util.*;
import java.util.concurrent.*;
import org.springframework.beans.factory.InitializingBean;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import com.project.casino.dto.*;
import com.project.casino.mapper.RoomMapper;

/** One authoritative table per room in this application server. */
@Service
public class BaccaratTableService implements InitializingBean,DisposableBean {
    @Autowired private BaccaratRoundStore store;
    @Autowired private RoomMapper rooms;
    @Autowired private com.project.casino.service.RoomService roomService;
    private final Object provisionLock=new Object();
    private static final Logger LOG=LoggerFactory.getLogger(BaccaratTableService.class);
    private final Map<Long,Table> tables=new ConcurrentHashMap<>();
    private ScheduledExecutorService timer;
    private java.util.function.LongSupplier clock=System::currentTimeMillis;
    public BaccaratTableService() {}
    BaccaratTableService(BaccaratRoundStore store,RoomMapper rooms,java.util.function.LongSupplier clock){this.store=store;this.rooms=rooms;this.clock=clock;}
    private static final class Table {
        final Long roomId;
        final BaccaratShoe shoe=new BaccaratShoe();
        final List<Map<String,Object>> shoeResults=new ArrayList<>();
        final Map<Long,Long> seen=new HashMap<>();
        final Map<Long,Integer> seats=new HashMap<>();
        final Map<Long,Integer> preferredSeats=new HashMap<>();
        final Map<Long,String> names=new HashMap<>();
        final Set<Long> eligible=new HashSet<>();
        final Map<Long,BetDto> bets=new HashMap<>();
        final List<String> player=new ArrayList<>(),banker=new ArrayList<>();
        String phase="WAITING";
        long started,deadline,lastError;
        GameRoundDto round;
        Map<String,Object> result;
        Table(Long roomId){this.roomId=roomId;}
    }
    @Override public void afterPropertiesSet(){
        timer=Executors.newSingleThreadScheduledExecutor(r->{Thread t=new Thread(r,"baccarat-round-clock");t.setDaemon(true);return t;});
        timer.scheduleWithFixedDelay(()->{for(Table table:tables.values())synchronized(table){
            try{advance(table,clock.getAsLong());}catch(Exception e){if(clock.getAsLong()-table.lastError>5000){table.lastError=clock.getAsLong();LOG.error("Baccarat round temporarily blocked for room {}",table.roomId,e);}}
        }},250,250,TimeUnit.MILLISECONDS);
    }
    @Override public void destroy(){if(timer!=null)timer.shutdownNow();}
    private Table table(Long roomId,Long userId){
        RoomDto room=rooms.findRoomById(roomId);
        if(room==null||!"BACCARAT".equals(room.getGameCode())||"CLOSED".equals(room.getStatus()))throw new IllegalArgumentException("Baccarat room unavailable");
        RoomParticipantDto profile=rooms.findActiveParticipant(roomId,userId);
        if(profile==null)throw new SecurityException("Join the room first");
        Table t=tables.computeIfAbsent(roomId,id->{store.recover(id);return new Table(id);});
        synchronized(t){t.names.put(userId,profile.getNickname());}return t;
    }
    public RoomDto join(Long userId){
        synchronized(provisionLock){
            RoomDto target=null;
            for(RoomDto candidate:rooms.findRooms("BACCARAT","OPEN")){
                if("Aureum BACCARAT Shared Table".equals(candidate.getRoomName())&&Integer.valueOf(0).equals(candidate.getIsPrivate())&&Integer.valueOf(10).equals(candidate.getMaxPlayers())
                    &&(rooms.findActiveParticipant(candidate.getRoomId(),userId)!=null||rooms.countActiveParticipants(candidate.getRoomId())<10)){target=candidate;break;}
            }
            if(target==null){RoomDto request=new RoomDto();request.setGameCode("BACCARAT");request.setHostUserId(userId);request.setMaxPlayers(10);request.setRoomName("Aureum BACCARAT Shared Table");target=roomService.createRoom(request);}
            if(rooms.findActiveParticipant(target.getRoomId(),userId)==null)roomService.joinRoom(target.getRoomId(),userId,null,null);
            return target;
        }
    }
    public RoomDto join(Long userId,Integer preferredSeat){
        if(preferredSeat!=null&&(preferredSeat<1||preferredSeat>10))throw new IllegalArgumentException("Seat out of range");
        RoomDto room=join(userId);
        if(preferredSeat!=null){Table t=table(room.getRoomId(),userId);synchronized(t){t.preferredSeats.put(userId,preferredSeat);}}
        return room;
    }
    private boolean isPublicSpectatorTable(Long roomId) {
        RoomDto room = rooms.findRoomById(roomId);
        return room != null && Integer.valueOf(0).equals(room.getIsPrivate())
            && !"CLOSED".equals(room.getStatus());
    }

    public List<Map<String, Object>> spectatorTables() {
        List<Table> ordered = new ArrayList<>(tables.values());
        ordered.sort(Comparator.comparing(t -> t.roomId));
        List<Map<String, Object>> result = new ArrayList<>();
        for (Table t : ordered) {
            synchronized (t) {
                if (t.seen.isEmpty() || t.round == null || !isPublicSpectatorTable(t.roomId)) continue;
                List<String> names = new ArrayList<>();
                for (Long userId : t.seen.keySet()) {
                    String name = t.names.get(userId);
                    if (name != null && !name.isEmpty()) names.add(name);
                }
                names.sort(String::compareTo);
                result.add(Map.of("roomId", t.roomId, "names", names));
            }
        }
        return result;
    }

    public Map<String, Object> spectatorState(Long roomId) {
        Table t = tables.get(roomId);
        if (t == null || !isPublicSpectatorTable(roomId)) {
            return Map.of("roomId", roomId, "live", false, "phase", "WAITING");
        }
        synchronized (t) {
            if (t.seen.isEmpty() || t.round == null) {
                return Map.of("roomId", roomId, "live", false, "phase", "WAITING");
            }
            Map<String, Object> snapshot = snapshot(t, null, clock.getAsLong(), false);
            Map<String, Object> view = new LinkedHashMap<>();
            view.put("roomId", roomId);
            view.put("live", true);
            for (String field : List.of("roundId", "roundNo", "phase",
                    "playerCards", "bankerCards", "participants", "result")) {
                view.put(field, snapshot.get(field));
            }
            return view;
        }
    }
    /** Read-only feed: never joins a spectator, advances a round, or exposes a hidden card. */
    public Map<String,Object> spectate(){
        Table chosen=null;int largest=0;
        for(Table t:tables.values())synchronized(t){
            if(t.seen.size()<=largest||t.round==null)continue;
            RoomDto room=rooms.findRoomById(t.roomId);
            if(room!=null&&Integer.valueOf(0).equals(room.getIsPrivate())&&!"CLOSED".equals(room.getStatus())){chosen=t;largest=t.seen.size();}
        }
        if(chosen!=null)synchronized(chosen){if(!chosen.seen.isEmpty()){
            Map<String,Object> data=snapshot(chosen,null,clock.getAsLong());data.put("live",true);data.put("roomId",chosen.roomId);return data;
        }}
        Map<String,Object> idle=new LinkedHashMap<>();idle.put("live",false);idle.put("phase","SHOWTIME");idle.put("players",0);idle.put("playerCards",Collections.emptyList());idle.put("bankerCards",Collections.emptyList());idle.put("participants",Collections.emptyList());idle.put("recentRounds",Collections.emptyList());return idle;
    }
    public Map<String,Object> state(Long roomId,Long userId){
        Table t=table(roomId,userId);synchronized(t){
            long now=clock.getAsLong();t.seen.entrySet().removeIf(e->now-e.getValue()>10000);t.seats.keySet().retainAll(t.seen.keySet());
            if(!t.seen.containsKey(userId)&&t.seen.size()>=10)throw new IllegalStateException("Table is full");
            t.seen.put(userId,now);if(!t.seats.containsKey(userId)){
                Integer preferred=t.preferredSeats.remove(userId);
                if(preferred!=null&&!t.seats.containsValue(preferred))t.seats.put(userId,preferred);
                else for(int seat:new int[]{5,6,4,7,3,8,2,9,1,10})if(!t.seats.containsValue(seat)){t.seats.put(userId,seat);break;}
            }advance(t,now);return snapshot(t,userId,now);
        }
    }
    public Map<String,Object> bet(Long roomId,Long userId,Long roundId,String option,long amount){
        Table t=table(roomId,userId);synchronized(t){
            long now=clock.getAsLong();advance(t,now);
            if(t.round==null||!t.round.getRoundId().equals(roundId))throw new IllegalArgumentException("Round has changed");
            if(t.bets.containsKey(userId)) {
                BetDto prior=t.bets.get(userId);
                if(prior.getBetAmount()!=amount||!prior.getBetOption().equals(option))throw new IllegalArgumentException("Bet already confirmed");
                return snapshot(t,userId,now);
            }
            if(!"BETTING".equals(t.phase)||now>=t.deadline||!t.eligible.contains(userId))throw new IllegalArgumentException("Betting is closed for this player");
            if(!Arrays.asList("PLAYER","BANKER","TIE").contains(option)||amount<100||amount>100000||amount%100!=0)throw new IllegalArgumentException("Invalid bet");
            t.bets.put(userId,store.bet(roundId,userId,option,amount));advance(t,now);return snapshot(t,userId,now);
        }
    }
    public void leave(Long roomId,Long userId){Table t=tables.get(roomId);if(t!=null)synchronized(t){t.seen.remove(userId);t.preferredSeats.remove(userId);t.seats.remove(userId);t.names.remove(userId);t.eligible.remove(userId);advance(t,clock.getAsLong());}}
    private void phase(Table t,String phase,long now,long duration){t.phase=phase;t.started=now;t.deadline=now+duration;}
    private void advance(Table t,long now){
        t.seen.entrySet().removeIf(e->now-e.getValue()>10000);t.seats.keySet().retainAll(t.seen.keySet());t.names.keySet().retainAll(t.seen.keySet());
        switch(t.phase){
            case "WAITING":
                if(t.seen.isEmpty())return;
                t.round=store.start(t.roomId);
                int previousShoe=t.shoe.serial();
                t.shoe.prepareRound();
                if(t.shoe.serial()!=previousShoe)t.shoeResults.clear();
                t.player.clear();t.banker.clear();t.bets.clear();t.eligible.clear();t.result=null;
                phase(t,"SHUFFLING",now,3500);break;
            case "SHUFFLING":
                if(now<t.deadline)return;
                t.player.add(t.shoe.draw());t.banker.add(t.shoe.draw());t.player.add(t.shoe.draw());t.banker.add(t.shoe.draw());
                phase(t,"DEALING",now,2600);break;
            case "DEALING":if(now>=t.deadline)phase(t,"FIRST_OPEN",now,1400);break;
            case "FIRST_OPEN":
                if(now>=t.deadline){t.eligible.addAll(t.seen.keySet());phase(t,"BETTING",now,30000);}break;
            case "BETTING":
                if(now>=t.deadline||!t.eligible.isEmpty()&&t.bets.keySet().containsAll(t.eligible)){
                    t.result=t.shoe.finish(t.player,t.banker);phase(t,"REVEAL",now,4500);
                }break;
            case "REVEAL":
                if(now>=t.deadline){
                    for(BetDto bet:store.settle(t.round.getRoundId(),t.result))t.bets.put(bet.getUserId(),bet);
                    Map<String,Object> record=new LinkedHashMap<>();
                    record.put("roundNo",t.round.getRoundNo());
                    record.put("winner",t.result.get("winner"));
                    record.put("playerScore",t.result.get("playerScore"));
                    record.put("bankerScore",t.result.get("bankerScore"));
                    t.shoeResults.add(record);
                    phase(t,"RESULT",now,10000);
                }break;
            case "RESULT":if(now>=t.deadline)phase(t,"WAITING",now,0);break;
            default:throw new IllegalStateException("Unknown phase");
        }
    }
    private Map<String,Object> snapshot(Table t,Long userId,long now){
        return snapshot(t, userId, now, true);
    }

    private Map<String,Object> snapshot(Table t,Long userId,long now,boolean includeHistory){
        Map<String,Object> s=new LinkedHashMap<>();s.put("serverTime",now);s.put("phase",t.phase);s.put("phaseStartedAt",t.started);s.put("deadline",t.deadline);
        s.put("roundId",t.round==null?null:t.round.getRoundId());s.put("roundNo",t.round==null?0:t.round.getRoundNo());s.put("shoeSerial",t.shoe.serial());s.put("remainingCards",t.shoe.remaining());s.put("shoeResults",List.copyOf(t.shoeResults));
        s.put("players",t.seen.size());s.put("eligibleCount",t.eligible.size());s.put("confirmedCount",t.bets.size());s.put("eligible",t.eligible.contains(userId));s.put("myBet",t.bets.get(userId));
        List<Map<String,Object>> participants=new ArrayList<>();
        List<Long> users=new ArrayList<>(t.seen.keySet());users.sort(Comparator.comparingInt(u->t.seats.getOrDefault(u,99)));
        for(Long user:users){
            Map<String,Object> person=new LinkedHashMap<>();int seat=t.seats.getOrDefault(user,1);
            String name=t.names.get(user);person.put("seatNo",seat);person.put("nickname",name==null||name.isEmpty()?"Player "+seat:name);person.put("self",user.equals(userId));
            person.put("eligible",t.eligible.contains(user));BetDto bet=t.bets.get(user);person.put("confirmed",bet!=null);
            if(bet!=null){person.put("betOption",bet.getBetOption());person.put("betAmount",bet.getBetAmount());}participants.add(person);
        }
        s.put("participants",participants);
        List<String> p=new ArrayList<>(),b=new ArrayList<>();
        for(int i=0;i<t.player.size();i++){boolean open=Arrays.asList("REVEAL","RESULT").contains(t.phase)||i==0&&Arrays.asList("FIRST_OPEN","BETTING").contains(t.phase);p.add(open?t.player.get(i):null);}
        for(int i=0;i<t.banker.size();i++){boolean open=Arrays.asList("REVEAL","RESULT").contains(t.phase)||i==0&&Arrays.asList("FIRST_OPEN","BETTING").contains(t.phase);b.add(open?t.banker.get(i):null);}
        s.put("playerCards",p);s.put("bankerCards",b);s.put("result","RESULT".equals(t.phase)?t.result:null);if (includeHistory) s.put("recentRounds",store.history(t.roomId));return s;
    }
}
