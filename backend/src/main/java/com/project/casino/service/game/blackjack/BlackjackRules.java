package com.project.casino.service.game.blackjack;

import java.util.*;

/** Six-deck S17 table, 3:2 naturals, one split, double after split except split aces. */
public final class BlackjackRules {
    public static int rank(String card) { String r=card.substring(1); return "A".equals(r)?14:"K".equals(r)?13:"Q".equals(r)?12:"J".equals(r)?11:Integer.parseInt(r); }
    public static int score(List<String> cards) {
        int total=0,aces=0;
        for(String c:cards){int rank=rank(c);if(rank==14){total+=11;aces++;}else total+=Math.min(10,rank);}
        while(total>21&&aces-->0)total-=10;
        return total;
    }
    public static boolean soft(List<String> cards) { int hard=0;boolean ace=false;for(String c:cards){int r=rank(c);hard+=r==14?1:Math.min(10,r);ace|=r==14;}return ace&&hard+10<=21; }
    public static boolean natural(List<String> cards,boolean split){return !split&&cards.size()==2&&score(cards)==21;}
    public static boolean pair(List<String> cards){return cards.size()==2&&rank(cards.get(0))==rank(cards.get(1));}
    public static long payout(List<String> player,boolean split,List<String> dealer,long wager){
        int p=score(player),d=score(dealer);boolean pn=natural(player,split),dn=natural(dealer,false);
        if(p>21)return 0;if(dn)return pn?wager:0;if(pn)return wager*5/2;
        if(d>21||p>d)return wager*2;if(p==d)return wager;return 0;
    }
    private BlackjackRules(){}
}
