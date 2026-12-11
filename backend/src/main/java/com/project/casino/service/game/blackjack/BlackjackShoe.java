package com.project.casino.service.game.blackjack;

import java.util.*;
import static com.project.casino.service.game.common.GameRandom.RANDOM;

public final class BlackjackShoe {
    private final Deque<String> cards=new ArrayDeque<>();
    private final List<String> discard=new ArrayList<>();
    public BlackjackShoe(){shuffle();}
    public boolean beginRound(){if(cards.size()<80){shuffle();return true;}return false;}
    private void shuffle(){List<String> all=new ArrayList<>();for(int deck=0;deck<6;deck++)for(String s:new String[]{"S","H","D","C"})for(String r:new String[]{"A","2","3","4","5","6","7","8","9","10","J","Q","K"})all.add(s+r);Collections.shuffle(all,RANDOM);cards.clear();cards.addAll(all);discard.clear();}
    public String draw(){if(cards.isEmpty()&&!discard.isEmpty()){Collections.shuffle(discard,RANDOM);cards.addAll(discard);discard.clear();}if(cards.isEmpty())throw new IllegalStateException("Shoe exhausted");return cards.removeFirst();}
    public void discard(Collection<String> used){discard.addAll(used);}
    public int remaining(){return cards.size();}
}
