package com.project.casino.service.game.baccarat;

import java.security.SecureRandom;
import java.util.*;

/** Two physical decks. Played cards cannot reappear until a new shoe is created. */
public final class BaccaratShoe {
    private final Random random;
    private final List<String> remaining = new ArrayList<>();
    private int serial;
    public BaccaratShoe() { this(new SecureRandom()); }
    public BaccaratShoe(Random random) { this.random = random; }
    public void prepareRound() {
        // At most six cards are needed. Never refill halfway through a round.
        if (remaining.size() < 6) {
            remaining.clear();
            for (int deck = 0; deck < 2; deck++)
                for (String suit : new String[]{"S","H","D","C"})
                    for (String rank : new String[]{"A","2","3","4","5","6","7","8","9","10","J","Q","K"})
                        remaining.add(suit + rank);
            serial++;
        }
        Collections.shuffle(remaining, random);
    }
    public String draw() {
        if (remaining.isEmpty()) throw new IllegalStateException("Shoe is empty");
        return remaining.remove(remaining.size() - 1);
    }
    public int remaining() { return remaining.size(); }
    public int serial() { return serial; }
    private static int value(String card) {
        String r=card.substring(1);
        return "A".equals(r)?1:Arrays.asList("10","J","Q","K").contains(r)?0:Integer.parseInt(r);
    }
    public static int score(List<String> cards) { return cards.stream().mapToInt(BaccaratShoe::value).sum()%10; }
    public Map<String,Object> finish(List<String> player, List<String> banker) {
        int p=score(player),b=score(banker);
        if(p<8&&b<8) {
            Integer third=null;
            if(p<=5){String c=draw();player.add(c);third=value(c);}
            boolean draw=third==null?b<=5:b<=2||b==3&&third!=8||b==4&&third>=2&&third<=7||b==5&&third>=4&&third<=7||b==6&&third>=6&&third<=7;
            if(draw)banker.add(draw());
        }
        p=score(player);b=score(banker);
        Map<String,Object> result=new LinkedHashMap<>();
        result.put("playerCards",new ArrayList<>(player));result.put("bankerCards",new ArrayList<>(banker));
        result.put("playerScore",p);result.put("bankerScore",b);result.put("winner",p>b?"PLAYER":p<b?"BANKER":"TIE");
        return result;
    }
}
