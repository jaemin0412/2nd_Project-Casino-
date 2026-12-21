package com.project.casino.service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.project.casino.mapper.ChipMapper;
import com.project.casino.mapper.SecretKeyMapper;

@Service
public class SecretKeyService {
    private static final List<String> ORDER = Arrays.asList("KEY_BG", "KEY_JM", "KEY_JS");
    private static final int REQUIRED = 7;
    @Autowired private SecretKeyMapper keys;
    @Autowired private ChipMapper chips;

    private String nextKey(List<String> owned) {
        for (String key : ORDER) if (!owned.contains(key)) return key;
        return null;
    }
    private String today() { return LocalDate.now(ZoneId.of("Asia/Seoul")).toString(); }
    private long stat(Map<String,Object> stats, String key) {
        Object value = stats == null ? null : stats.get(key);
        return value instanceof Number ? ((Number)value).longValue() : 0;
    }
    private Map<String,Object> task(String title, long progress, long target) {
        Map<String,Object> task = new LinkedHashMap<>();
        task.put("title",title); task.put("progress",progress); task.put("target",target);
        task.put("complete",progress >= target);
        return task;
    }
    private List<Map<String,Object>> tasks(Long userId) {
        Map<String,Object> stats = chips.selectTodayMissionStats(userId);
        long played = stat(stats,"play_count");
        return Arrays.asList(task("게임 3판 완료",played,3),
            task("게임 1회 승리",stat(stats,"win_count"),1),
            task("일일 베팅 10,000칩",stat(stats,"total_wagered"),10000),
            task("게임 5판 완료",played,5),
            task("서로 다른 게임 2종 완료",keys.distinctGames(userId),2));
    }
    private Map<String,Object> state(Long userId, List<String> owned, List<Map<String,Object>> tasks, String day) {
        String next = nextKey(owned);
        int fragments = next == null ? 0 : keys.countFragments(userId,next);
        Map<String,Object> result = new LinkedHashMap<>();
        result.put("ownedKeys",owned); result.put("nextKey",next);
        result.put("fragments",Math.min(REQUIRED,fragments)); result.put("required",REQUIRED);
        result.put("todayGranted",keys.countToday(userId,day)>0);
        result.put("tasks",tasks);
        result.put("inventory",keys.inventory(userId));
        return result;
    }
    @Transactional
    public Map<String,Object> progress(Long userId) {
        if(keys.lockUser(userId)==null) throw new IllegalArgumentException("회원 정보를 확인할 수 없습니다.");
        String day = today();
        List<String> owned = keys.ownedKeys(userId);
        List<Map<String,Object>> tasks = tasks(userId);
        String next = nextKey(owned);
        if(next != null && keys.countFragments(userId,next)<REQUIRED &&
            tasks.stream().allMatch(t -> Boolean.TRUE.equals(t.get("complete")))) {
            keys.earnFragment(userId,day,next);
        }
        return state(userId,owned,tasks,day);
    }
    @Transactional
    public Map<String,Object> craft(Long userId) {
        if(keys.lockUser(userId)==null) throw new IllegalArgumentException("회원 정보를 확인할 수 없습니다.");
        List<String> owned=keys.ownedKeys(userId);
        String next=nextKey(owned);
        if(next == null || keys.countFragments(userId,next)<REQUIRED) throw new IllegalArgumentException("열쇠 조각 7개가 필요합니다.");
        if(keys.craftKey(userId,next)!=1) throw new IllegalStateException("열쇠 등록 SQL을 확인해 주세요.");
        return state(userId,keys.ownedKeys(userId),tasks(userId),today());
    }
    public boolean canEnter(Long userId,String keyCode) {
        return ORDER.contains(keyCode) && keys.ownedKeys(userId).contains(keyCode);
    }
}
