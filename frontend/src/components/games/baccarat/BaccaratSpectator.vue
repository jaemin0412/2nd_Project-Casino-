<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import api from '../../../api';
import { parseCard } from '../../../games/common/cards.js';
import { PHASE_LABELS, publicScore } from '../../../three/games/baccarat/roundCanvas.js';

const emit = defineEmits(['exit']);
const tables = ref([]);
const roomId = ref(null);
const state = ref(null);
const loading = ref(true);
const error = ref('');
let controller;
let timer;
let allowAutoSelect = true;

const sides = [{ key: "playerCards", label: "PLAYER" }, { key: "bankerCards", label: "BANKER" }];
const resultLabels = { PLAYER: "PLAYER 승리", BANKER: "BANKER 승리", TIE: "무승부" };
function cardText(code) {
  if (!code) return "◆";
  const card = parseCard(code);
  return card.rank + card.suit;
};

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
      const url = id === null ? '/baccarat/spectator/tables' : '/baccarat/rooms/' + id + '/spectator';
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
        <h2>바카라 관전</h2>
        <button v-if="roomId !== null" @click="chooseAnother">테이블 목록</button>
        <button @click="emit('exit')">나가기 (Esc)</button>
      </header>
      <p v-if="error" role="status">{{ error }}</p>
      <p v-if="loading">테이블 확인 중…</p>
      <template v-else-if="roomId === null">
        <p v-if="!tables.length && !error">진행 중인 바카라 테이블을 기다리고 있어요.</p>
        <button v-for="table in tables" :key="table.roomId" class="choice"
          @click="startWatching(table.roomId)">
          테이블 {{ table.roomId }} · {{ table.names.join(' · ') }}
        </button>
      </template>
      <template v-else-if="state">
        <p v-if="!state.live" role="status">이 테이블에서 다음 판을 기다리고 있어요.</p>
        <template v-else>
          <p>테이블 {{ roomId }} · {{ state.roundNo }}번째 판 · {{ PHASE_LABELS[state.phase] || state.phase }}</p>
          <div class="felt sides" :key="state.roundId">
            <section v-for="side in sides" :key="side.key" :class="['side', side.key]">
              <strong>{{ side.label }}</strong>
              <small>{{ publicScore(state[side.key]) }}</small>
              <div class="hand">
                <span v-for="(card, i) in state[side.key]" :key="i" class="card"
                  :aria-label="card ? cardText(card) : '미공개 카드'"
                  :class="{ back: !card, red: card && /^[HD]/.test(card) }">
                  {{ cardText(card) }}
                </span>
              </div>
            </section>
          </div>
          <p v-if="state.result?.winner" class="result" role="status">
            {{ resultLabels[state.result.winner] || state.result.winner }}
          </p>
          <ul class="participants" aria-label="참가자">
            <li v-for="player in state.participants" :key="player.seatNo">
              {{ player.seatNo }}번 · {{ player.nickname }}
            </li>
          </ul>
        </template>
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
.sides { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:clamp(8px,4vw,40px); }
.side { display:grid; justify-items:center; align-content:start; min-height:160px; gap:8px; }
.playerCards strong { color:#ffb4c0; } .bankerCards strong { color:#accfff; }
.result { text-align:center; color:#ffe2a0; font-weight:bold; }
.participants { display:flex; flex-wrap:wrap; gap:.55rem; padding:0; list-style:none; }
.participants li { padding:.35rem .65rem; background:#142724; border-radius:6px; }
.hand { min-height:20px; margin:.3rem 0; }
.card { display:grid; place-items:center; min-width:32px; height:45px; background:#f8f2df; color:#172022;
  border-radius:4px; font:bold 18px Georgia,serif; animation:deal .22s ease-out; }
.card.red { color:#a42437; } .card.back { background:#6c2f40; color:#ebcf93; border:1px solid #e0c48e; }
@keyframes deal { from { transform:translateY(-9px); opacity:.4; } }
@media(max-width:480px) { .sides .hand { justify-content:center; } }
@media(prefers-reduced-motion:reduce) { .card { animation:none; } }
</style>
