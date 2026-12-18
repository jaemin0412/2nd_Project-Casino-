<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import api from '../../../api';

const emit = defineEmits(['exit']);
const tables = ref([]);
const roomId = ref(null);
const state = ref(null);
const loading = ref(true);
const error = ref('');
let controller;
let timer;
let allowAutoSelect = true;

const phases = {
  WAITING: '다음 경기 대기', SHUFFLING: '셔플 중', BETTING: '베팅 중',
  DEALING: '카드 배분 중', PLAYER_TURNS: '플레이어 차례',
  DEALER: '딜러 차례', RESULT: '라운드 종료',
};
const suits = { S: '♠', H: '♥', D: '♦', C: '♣' };
function cardText(card) {
  return card ? (suits[card[0]] || '') + card.slice(1) : '◆';
}

function startWatching(id) {
  clearTimeout(timer);
  controller?.abort();
  controller = new AbortController();
  roomId.value = id;
  state.value = null;
  tables.value = [];
  error.value = '';
  loading.value = true;
  const signal = controller.signal;

  async function refresh() {
    try {
      const url = id === null ? '/blackjack/spectator/tables' : '/blackjack/rooms/' + id + '/spectator';
      const response = await api.get(url, { signal, timeout: 5000 });
      if (signal.aborted) return;
      const data = response.data.data;
      if (id === null) {
        tables.value = data;
        if (allowAutoSelect && data.length === 1) {
          startWatching(data[0].roomId);
          return;
        }
      } else {
        state.value = data;
      }
      error.value = '';
    } catch {
      if (!signal.aborted) error.value = '연결을 다시 확인하고 있어요.';
    } finally {
      if (!signal.aborted) {
        loading.value = false;
        const delay = document.hidden ? 2500 : id === null ? 1500 : 500;
        timer = setTimeout(refresh, delay);
      }
    }
  }
  refresh();
}
function chooseAnother() {
  allowAutoSelect = false;
  startWatching(null);
}
function onKey(event) {
  if (event.key === 'Escape') emit('exit');
}
onMounted(() => {
  window.addEventListener('keydown', onKey);
  startWatching(null);
});
onBeforeUnmount(() => {
  controller?.abort();
  clearTimeout(timer);
  window.removeEventListener('keydown', onKey);
});
</script>

<template>
  <main class="watch">
    <article>
      <header>
        <h2>블랙잭 관전</h2>
        <button v-if="roomId !== null" @click="chooseAnother">테이블 목록</button>
        <button @click="emit('exit')">나가기 (Esc)</button>
      </header>
      <p v-if="error" role="status">{{ error }}</p>
      <p v-if="loading">테이블 확인 중…</p>
      <template v-else-if="roomId === null">
        <p v-if="!tables.length && !error">진행 중인 블랙잭 테이블을 기다리고 있어요.</p>
        <button v-for="table in tables" :key="table.roomId" class="choice"
          @click="startWatching(table.roomId)">
          테이블 {{ table.roomId }} · {{ table.names.join(' · ') }}
        </button>
      </template>
      <template v-else-if="state">
        <p>테이블 {{ roomId }} <span v-if="state.roundNo">· {{ state.roundNo }}번째 판</span>
          · {{ phases[state.phase] || state.phase }}</p>
        <div v-if="state.phase !== 'WAITING'" class="felt" :key="state.roundId">
          <section class="dealer">
            <strong>딜러</strong>
            <div class="hand">
              <span v-for="(card, i) in state.dealerCards" :key="i" class="card"
                :class="{ back: !card, red: card && /^[HD]/.test(card) }">
                {{ cardText(card) }}
              </span>
            </div>
          </section>
          <div class="seats">
            <section v-for="n in 6" :key="n" class="seat" :class="{ active: state.activeSeat === n }">
              <small>{{ n }}번 좌석 <b v-if="state.activeSeat === n">· 차례</b></small>
              <template v-for="seat in state.seats.filter(s => s.seatNo === n)" :key="seat.seatNo">
                <strong>{{ seat.nickname }}</strong>
                <div v-for="h in seat.hands" :key="h.id">
                  <div class="hand">
                    <span v-for="(card, i) in h.cards.slice(0, h.dealtCount)" :key="i"
                      class="card" :class="{ back: !card, red: card && /^[HD]/.test(card) }">
                      {{ cardText(card) }}
                    </span>
                  </div>
                  <small>{{ h.wager.toLocaleString() }} 칩<span v-if="h.score != null"> · {{ h.score }}점</span></small>
                  <b v-if="state.phase === 'RESULT' && h.netProfit != null">
                    {{ h.netProfit > 0 ? '승리' : h.netProfit < 0 ? '패배' : '무승부' }}
                  </b>
                </div>
              </template>
            </section>
          </div>
        </div>
      </template>
    </article>
  </main>
</template>

<style scoped>
.watch { position:fixed; inset:0; z-index:900; overflow:auto; display:grid; align-items:center;
  padding:clamp(12px,4vw,50px); background:#0b1515; color:#faf2e1; }
article { width:min(960px,100%); margin:auto; }
header,.hand { display:flex; align-items:center; gap:.4rem; flex-wrap:wrap; }
h2 { margin:0 auto 0 0; color:#efd093; }
button { background:#262a28; border:1px solid #8e7653; color:#fff0cc; padding:.65rem 1rem; border-radius:8px; cursor:pointer; }
.choice { display:block; margin:.5rem 0; }
.felt { background:radial-gradient(ellipse at top,#28694e,#10392e 75%); border:8px solid #614330;
  border-radius:28px 28px 18% 18% / 28px 28px 7% 7%; padding:clamp(12px,3vw,34px); }
.dealer { display:grid; justify-items:center; gap:.5rem; min-height:95px; }
.seats { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:.6rem; }
.seat { min-height:80px; padding:.65rem; border:1px solid #72947c; border-radius:12px; background:#123a30; }
.seat.active { border-color:#ffd880; box-shadow:0 0 0 2px #ffd880; }
.seat strong,.seat b { display:block; } small { color:#f1dbad; }
.hand { min-height:20px; margin:.3rem 0; }
.card { display:grid; place-items:center; min-width:32px; height:45px; background:#f8f2df; color:#172022;
  border-radius:4px; font:bold 18px Georgia,serif; animation:deal .22s ease-out; }
.card.red { color:#a42437; } .card.back { background:#6c2f40; color:#ebcf93; border:1px solid #e0c48e; }
@keyframes deal { from { transform:translateY(-9px); opacity:.4; } }
@media(max-width:600px) { .seats { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@media(prefers-reduced-motion:reduce) { .card { animation:none; } }
</style>
