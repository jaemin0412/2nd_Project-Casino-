import { computed, nextTick, onBeforeUnmount, ref } from 'vue';
import { gameSfx } from '../../../../utils/gameSfx.js';
import { sound } from '../../../../utils/sound.js';
import { chipTier, chipCount } from './sevenCardVisuals.js';

export function useSevenCardPresentation(root) {
  const pending = ref(new Set()), flights = ref([]), popups = ref([]);
  const dealing = computed(() => pending.value.size > 0);
  let previous = null, nextDeal = 0, sequence = 0;
  const timers = new Set();
  function later(fn, delay) {
    const timer = setTimeout(() => { timers.delete(timer); fn(); }, delay);
    timers.add(timer);
  }
  function clear() {
    timers.forEach(clearTimeout); timers.clear();
    pending.value = new Set(); flights.value = []; popups.value = []; nextDeal = 0; previous = null;
  }
  function play(kind) {
    if (sound.isMuted()) return;
    if (kind === 'DEAL') gameSfx.deal();
    else if (kind === 'COLLECT') gameSfx.potCollect();
    else gameSfx.action(kind === 'ALL-IN' ? 'ALLIN' : kind);
  }
  async function fly(from, to, kind, duration, properties = {}) {
    await nextTick();
    const region = root.value?.getBoundingClientRect();
    const a = root.value?.querySelector(from)?.getBoundingClientRect();
    const b = root.value?.querySelector(to)?.getBoundingClientRect();
    if (!region || !a || !b) return;
    const id = ++sequence;
    flights.value.push({id, kind, duration, x:a.x+a.width/2-region.x,y:a.y+a.height/2-region.y,
      dx:b.x+b.width/2-a.x-a.width/2,dy:b.y+b.height/2-a.y-a.height/2,...properties});
    later(()=>{flights.value=flights.value.filter(f=>f.id!==id)},duration+30);
  }
  function sync(state, first) {
    const snapshot = {hand:state.handNo, seats:state.seats, game:state.game};
    if (first || !previous) { clear(); previous=snapshot; return; }
    const old = previous, newHand = old.hand !== snapshot.hand;
    if (newHand) clear();
    previous=snapshot;
    const seats = snapshot.seats, start = (Number(state.game?.dealerIdx ?? -1)+1+seats.length)%seats.length;
    const oldSeats = newHand ? [] : old.seats;
    const ordered = [...seats.slice(start), ...seats.slice(0,start)];
    let offset = Math.max(0,nextDeal-performance.now());
    for (let i=0;i<7;i++) for (const seat of ordered) {
      const prior = oldSeats.find(s=>s.seatIndex===seat.seatIndex);
      if (i >= (seat.cards?.length||0) || i < (prior?.cards?.length||0)) continue;
      const key=seat.seatIndex+':'+i;
      pending.value.add(key);
      later(()=>{
        play('DEAL');
        fly('.seven-card-shoe','[data-seven-seat="'+seat.seatIndex+'"] [data-card-index="'+i+'"]','card',320);
        later(()=>pending.value.delete(key),320);
      },offset);
      offset+=85;
    }
    nextDeal=performance.now()+offset;
    const logs = state.game?.logs || [];
    const oldLogs = newHand ? [] : old.game?.logs || [];
    const prefix = oldLogs.length ? logs.findIndex((line,i)=>line===oldLogs[0] && (oldLogs.length<2 || logs[i+1]===oldLogs[1])) : -1;
    const recent = newHand ? [] : logs.slice(0,prefix<0?logs.length:prefix);
    for (const seat of seats) {
      if (seat.isEmpty || seat.type==='empty') continue;
      const prior=oldSeats.find(s=>s.seatIndex===seat.seatIndex);
      const amount=Math.max(0,(seat.potContribution||0)-(prior?.potContribution||0));
      const line=recent.find(l=>typeof l==='string' && l.startsWith(seat.nickname+' ') && /다이\/폴드|체크|콜 |RAISE|ALLIN/.test(l.slice(seat.nickname.length+1)));
      const action=line?.slice(seat.nickname.length+1) || '';
      const kind= amount && seat.stack===0 ? 'ALL-IN' : action.startsWith('다이')?'FOLD':action.startsWith('체크')?'CHECK':action.startsWith('콜')?'CALL':action.startsWith('RAISE')?'RAISE':action.startsWith('ALLIN')?'ALL-IN':null;
      if (kind) {
        const id=++sequence; popups.value.push({id,seatIndex:seat.seatIndex,kind,amount});
        play(kind);later(()=>{popups.value=popups.value.filter(p=>p.id!==id)},kind==='ALL-IN'?1600:1050);
      }
      if (amount) fly('[data-seven-seat="'+seat.seatIndex+'"]','.seven-pot-pile','chip',600,{tier:chipTier(amount),count:chipCount(amount)});
    }
    if (snapshot.game?.resultBanner && (newHand || !old.game?.resultBanner)) {
      later(()=>{
        const winners=String(snapshot.game.winnerShowcase?.winnerName||'').split(' & ');
        for(const seat of seats.filter(s=>winners.includes(s.nickname))) fly('.seven-pot-pile','[data-seven-seat="'+seat.seatIndex+'"]','chip',700,{tier:chipTier(snapshot.game.resultBanner.pot),count:8});
        play('COLLECT');
      },offset+350);
    }
  }
  onBeforeUnmount(clear);
  return {pending, flights, popups, dealing, sync};
}

