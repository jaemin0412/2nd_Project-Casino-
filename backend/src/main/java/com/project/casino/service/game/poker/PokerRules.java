package com.project.casino.service.game.poker;
import java.util.*;
public final class PokerRules {
 public static int rank(String c){String r=c.substring(1);switch(r){case "A":return 14;case "K":return 13;case "Q":return 12;case "J":return 11;default:return Integer.parseInt(r);}}
 public static int compare(int[] a,int[] b){for(int i=0;i<Math.max(a.length,b.length);i++){int d=(i<a.length?a[i]:0)-(i<b.length?b[i]:0);if(d!=0)return Integer.signum(d);}return 0;}
 public static int[] best(List<String> cards) { return cards.size() < 5 ? null : five(bestCards(cards)); }
 public static List<String> bestCards(List<String> cards) {
  List<String> chosen = Collections.emptyList();
  int[] best = null;
  for (int a = 0; a < cards.size() - 4; a++)
   for (int b = a + 1; b < cards.size() - 3; b++)
    for (int c = b + 1; c < cards.size() - 2; c++)
     for (int d = c + 1; d < cards.size() - 1; d++)
      for (int e = d + 1; e < cards.size(); e++) {
       List<String> hand = Arrays.asList(cards.get(a), cards.get(b), cards.get(c), cards.get(d), cards.get(e));
       int[] score = five(hand);
       if (best == null || compare(score, best) > 0) {
        best = score;
        chosen = hand;
       }
      }
  return chosen;
 }
 public static int[] five(List<String> cards){int[] ranks=cards.stream().mapToInt(PokerRules::rank).boxed().sorted(Collections.reverseOrder()).mapToInt(Integer::intValue).toArray();boolean flush=cards.stream().allMatch(c->c.charAt(0)==cards.get(0).charAt(0));Set<Integer> unique=new HashSet<>();for(int r:ranks)unique.add(r);int straight=0;if(unique.size()==5){if(ranks[0]-ranks[4]==4)straight=ranks[0];else if(unique.containsAll(Arrays.asList(14,5,4,3,2)))straight=5;}
 Map<Integer,Integer> counts=new HashMap<>();for(int r:ranks)counts.merge(r,1,Integer::sum);List<Integer> g=new ArrayList<>(counts.keySet());g.sort((a,b)->{int d=counts.get(b)-counts.get(a);return d!=0?d:b-a;});
 if(flush&&straight>0)return new int[]{8,straight};if(counts.get(g.get(0))==4)return new int[]{7,g.get(0),g.get(1)};if(counts.get(g.get(0))==3&&counts.get(g.get(1))==2)return new int[]{6,g.get(0),g.get(1)};
 if(flush)return new int[]{5,ranks[0],ranks[1],ranks[2],ranks[3],ranks[4]};if(straight>0)return new int[]{4,straight};int cat=counts.get(g.get(0))==3?3:counts.get(g.get(0))==2?(counts.get(g.get(1))==2?2:1):0;int[] out=new int[g.size()+1];out[0]=cat;for(int i=0;i<g.size();i++)out[i+1]=g.get(i);return out;}
 public static String name(int[] r){if(r==null)return "";if(r[0]==8&&r[1]==14)return "Royal Flush";return new String[]{"High Card","One Pair","Two Pair","Three of a Kind","Straight","Flush","Full House","Four of a Kind","Straight Flush"}[r[0]];}
 public static final class Entry {public final long id,amount;public final boolean folded;public final int[] score;public Entry(long id,long amount,boolean folded,int[] score){this.id=id;this.amount=amount;this.folded=folded;this.score=score;}}
 /** Entries are ordered clockwise left of the button for odd-chip allocation. */
 public static Map<Long,Long> distribute(List<Entry> entries){Map<Long,Long> out=new LinkedHashMap<>();SortedSet<Long> levels=new TreeSet<>();for(Entry e:entries){out.put(e.id,0L);if(e.amount>0)levels.add(e.amount);}long previous=0;for(long level:levels){List<Entry> contributors=new ArrayList<>(),eligible=new ArrayList<>();for(Entry e:entries)if(e.amount>=level){contributors.add(e);if(!e.folded)eligible.add(e);}long pot=(level-previous)*contributors.size();previous=level;if(eligible.isEmpty()){for(Entry e:contributors)out.put(e.id,out.get(e.id)+pot/contributors.size());continue;}List<Entry> winners=new ArrayList<>();for(Entry e:eligible){if(winners.isEmpty()||compare(e.score,winners.get(0).score)>0){winners.clear();winners.add(e);}else if(compare(e.score,winners.get(0).score)==0)winners.add(e);}long each=pot/winners.size(),odd=pot%winners.size();for(int i=0;i<winners.size();i++){Entry e=winners.get(i);out.put(e.id,out.get(e.id)+each+(i<odd?1:0));}}return out;}
}
