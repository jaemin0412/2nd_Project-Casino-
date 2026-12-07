<template>
  <div class="game-stage-overlay" :class="`theme-${gameCode.toLowerCase()}`">
    <div class="stage-content" :class="{ 'is-roulette': gameCode === 'ROULETTE' }">
      <!-- 1. 룰렛 상단 회전 휠 무대 -->
      <div v-if="gameCode === 'ROULETTE'" class="roulette-stage">
        <div class="wheel-frame">
          <div class="wheel-pointer">▼</div>
          <svg
            class="roulette-svg"
            viewBox="0 0 320 320"
            :style="{ transform: `rotate(${wheelRotation}deg)` }"
          >
            <circle cx="160" cy="160" r="154" fill="#2b1b12" stroke="#d4af37" stroke-width="4" />
            <g v-for="sector in rouletteSectors" :key="sector.num">
              <path :d="sector.path" :fill="sector.fill" stroke="#d4af37" stroke-width="0.8" />
              <text
                :x="sector.tx"
                :y="sector.ty"
                :transform="`rotate(${sector.angle}, ${sector.tx}, ${sector.ty})`"
                fill="#ffffff"
                font-size="8.5"
                font-weight="700"
                text-anchor="middle"
                dominant-baseline="middle"
              >
                {{ sector.num }}
              </text>
            </g>
            <circle cx="160" cy="160" r="88" fill="#171216" stroke="#d4af37" stroke-width="3" />
            <circle cx="160" cy="160" r="24" fill="url(#goldHub)" stroke="#f8e3a1" stroke-width="2" />
            <defs>
              <radialGradient id="goldHub" cx="40%" cy="35%" r="65%">
                <stop offset="0%" stop-color="#fff3b0" />
                <stop offset="100%" stop-color="#9e761d" />
              </radialGradient>
            </defs>
          </svg>
        </div>

        <div class="roulette-info-panel">
          <div class="roulette-status-card">
            <span class="status-tag">{{ playing ? 'SPINNING...' : 'WINNING NUMBER' }}</span>
            <div class="winning-ball" :class="rouletteBadgeTone">
              {{ playing ? '?' : (lastResult?.parsed?.winningNumber ?? '-') }}
            </div>
            <p class="status-sub">
              {{
                playing
                  ? '휠이 회전 중입니다...'
                  : lastResult?.parsed
                    ? `${lastResult.parsed.color || ''} · ${lastResult.parsed.parity || ''}`
                    : '아래 룰렛 판에 칩을 올리고 SPACE를 누르세요'
              }}
            </p>
          </div>

          <div v-if="recentHistory.length" class="history-strip">
            <span class="history-label">RECENT</span>
            <div class="history-items">
              <span
                v-for="(item, idx) in recentHistory"
                :key="idx"
                class="history-pill"
                :class="item.tone"
              >
                {{ item.label }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. 슬롯머신 풀스크린 무대 -->
      <div v-else-if="gameCode === 'SLOT'" class="slot-stage">
        <div class="slot-cabinet">
          <div class="slot-marquee">★ AUREUM GOLDEN 7 SLOT ★</div>
          <div class="reels-window">
            <div
              v-for="(sym, idx) in displayReels"
              :key="idx"
              class="reel-cell"
              :class="{ spinning: playing, win: !playing && lastResult?.isWin }"
            >
              <span class="reel-emoji">{{ SLOT_ICONS[sym] || sym }}</span>
              <small class="reel-name">{{ sym }}</small>
            </div>
          </div>
          <div class="paytable">
            <span>7️⃣×3 : 50x</span>
            <span>💎×3 : 20x</span>
            <span>🔔×3 : 10x</span>
            <span>🍒×3 : 5x</span>
          </div>
          <div class="slot-footer-text">
            {{ playing ? 'REELS SPINNING...' : (lastResult?.parsed?.outcomeLabel || 'READY TO SPIN') }}
          </div>
        </div>
      </div>

      <!-- 3. 바카라 풀스크린 무대 -->
      <div v-else-if="gameCode === 'BACCARAT'" class="baccarat-stage">
        <div
          class="baccarat-side player"
          :class="{ winner: !playing && lastResult?.parsed?.winner === 'PLAYER' }"
        >
          <span class="side-title">PLAYER</span>
          <div class="score-circle">
            {{ playing ? '·' : (lastResult?.parsed?.playerScore ?? '-') }}
          </div>
          <div v-if="playerCards.length" class="card-row">
            <div
              v-for="(c, i) in playerCards"
              :key="'p' + i"
              class="playing-card"
              :class="{ red: c.red }"
            >
              <span class="card-rank">{{ c.rank }}</span>
              <span class="card-suit">{{ c.suit }}</span>
            </div>
          </div>
        </div>

        <div class="baccarat-vs">
          <span>{{ playing ? 'DEALING' : (lastResult?.parsed?.winner || 'VS') }}</span>
        </div>

        <div
          class="baccarat-side banker"
          :class="{ winner: !playing && lastResult?.parsed?.winner === 'BANKER' }"
        >
          <span class="side-title">BANKER</span>
          <div class="score-circle">
            {{ playing ? '·' : (lastResult?.parsed?.bankerScore ?? '-') }}
          </div>
          <div v-if="bankerCards.length" class="card-row">
            <div
              v-for="(c, i) in bankerCards"
              :key="'b' + i"
              class="playing-card"
              :class="{ red: c.red }"
            >
              <span class="card-rank">{{ c.rank }}</span>
              <span class="card-suit">{{ c.suit }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch, onUnmounted } from 'vue';

const props = defineProps({
  gameCode: { type: String, required: true },
  playing: { type: Boolean, default: false },
  lastResult: { type: Object, default: null },
  recentRounds: { type: Array, default: () => [] },
});

const WHEEL_NUMBERS = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];
const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

const SLOT_ICONS = {
  SEVEN: '7️⃣',
  DIAMOND: '💎',
  BAR: '🅱️',
  BELL: '🔔',
  CHERRY: '🍒',
  LEMON: '🍋',
};
const SLOT_KEYS = Object.keys(SLOT_ICONS);

const SUIT_MAP = {
  S: { symbol: '♠', red: false },
  C: { symbol: '♣', red: false },
  H: { symbol: '♥', red: true },
  D: { symbol: '♦', red: true },
};

function parseCard(code) {
  if (!code || typeof code !== 'string') return { suit: '♠', rank: '?', red: false };
  const s = SUIT_MAP[code[0]] || { symbol: '♠', red: false };
  return { suit: s.symbol, rank: code.slice(1), red: s.red };
}

const rouletteSectors = computed(() => {
  const stepRad = (2 * Math.PI) / WHEEL_NUMBERS.length;
  const stepDeg = 360 / WHEEL_NUMBERS.length;
  return WHEEL_NUMBERS.map((num, idx) => {
    const a1 = (idx - 0.5) * stepRad - Math.PI / 2;
    const a2 = (idx + 0.5) * stepRad - Math.PI / 2;
    const mid = idx * stepRad - Math.PI / 2;

    const x1 = 160 + 148 * Math.cos(a1);
    const y1 = 160 + 148 * Math.sin(a1);
    const x2 = 160 + 148 * Math.cos(a2);
    const y2 = 160 + 148 * Math.sin(a2);
    const x3 = 160 + 92 * Math.cos(a2);
    const y3 = 160 + 92 * Math.sin(a2);
    const x4 = 160 + 92 * Math.cos(a1);
    const y4 = 160 + 92 * Math.sin(a1);

    const fill = num === 0 ? '#15803d' : RED_NUMBERS.has(num) ? '#b91c1c' : '#18181b';
    return {
      num,
      fill,
      angle: idx * stepDeg,
      tx: 160 + 125 * Math.cos(mid),
      ty: 160 + 125 * Math.sin(mid),
      path: `M ${x1} ${y1} A 148 148 0 0 1 ${x2} ${y2} L ${x3} ${y3} A 92 92 0 0 0 ${x4} ${y4} Z`,
    };
  });
});

const wheelRotation = ref(0);

watch(
  () => props.playing,
  (isPlaying) => {
    if (isPlaying && props.gameCode === 'ROULETTE') {
      wheelRotation.value += 720;
    }
  }
);

watch(
  () => props.lastResult,
  (res) => {
    if (props.gameCode === 'ROULETTE' && res?.parsed?.winningNumber !== undefined) {
      const idx = WHEEL_NUMBERS.indexOf(Number(res.parsed.winningNumber));
      if (idx !== -1) {
        const step = 360 / WHEEL_NUMBERS.length;
        const targetMod = (360 - ((idx * step) % 360)) % 360;
        const currentMod = ((wheelRotation.value % 360) + 360) % 360;
        const delta = ((targetMod - currentMod + 360) % 360) + 360;
        wheelRotation.value += delta;
      }
    }
  }
);

const rouletteBadgeTone = computed(() => {
  if (props.playing || props.lastResult?.parsed?.winningNumber === undefined) return 'idle';
  const n = Number(props.lastResult.parsed.winningNumber);
  if (n === 0) return 'green';
  return RED_NUMBERS.has(n) ? 'red' : 'black';
});

const displayReels = ref(['SEVEN', 'DIAMOND', 'SEVEN']);
let slotTimer = null;

watch(
  () => props.playing,
  (isPlaying) => {
    if (slotTimer) {
      clearInterval(slotTimer);
      slotTimer = null;
    }
    if (isPlaying && props.gameCode === 'SLOT') {
      slotTimer = setInterval(() => {
        displayReels.value = [
          SLOT_KEYS[Math.floor(Math.random() * SLOT_KEYS.length)],
          SLOT_KEYS[Math.floor(Math.random() * SLOT_KEYS.length)],
          SLOT_KEYS[Math.floor(Math.random() * SLOT_KEYS.length)],
        ];
      }, 75);
    } else if (props.lastResult?.parsed?.reels) {
      displayReels.value = props.lastResult.parsed.reels;
    }
  }
);

watch(
  () => props.lastResult,
  (res) => {
    if (props.gameCode === 'SLOT' && res?.parsed?.reels) {
      displayReels.value = res.parsed.reels;
    }
  }
);

onUnmounted(() => {
  if (slotTimer) clearInterval(slotTimer);
});

const playerCards = computed(() =>
  (props.lastResult?.parsed?.playerCards || []).map(parseCard)
);
const bankerCards = computed(() =>
  (props.lastResult?.parsed?.bankerCards || []).map(parseCard)
);

const recentHistory = computed(() => {
  return (props.recentRounds || [])
    .slice(0, 10)
    .map((round) => {
      try {
        const raw = round.resultData ?? round.result;
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!parsed) return null;
        if (props.gameCode === 'ROULETTE' && parsed.winningNumber !== undefined) {
          const n = Number(parsed.winningNumber);
          const tone = n === 0 ? 'green' : RED_NUMBERS.has(n) ? 'red' : 'black';
          return { label: String(n), tone };
        }
      } catch {
        return null;
      }
      return null;
    })
    .filter(Boolean);
});
</script>

<style scoped>
.game-stage-overlay {
  position: fixed;
  inset: 0;
  z-index: 28;
  display: flex;
  justify-content: center;
  padding: 112px 240px 210px 24px;
  background: radial-gradient(circle at 46% 35%, #134e3a 0%, #09241b 58%, #06090d 100%);
}
.theme-slot {
  background: radial-gradient(circle at 46% 38%, #3b1730 0%, #1a0b18 58%, #07070c 100%);
}
.stage-content {
  width: min(860px, 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.stage-content.is-roulette {
  justify-content: flex-start;
}

/* 룰렛 상단 영역 (하단 룰렛 판과 겹치지 않는 컴팩트 비율) */
.roulette-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 32px;
  margin-top: 4px;
}
.wheel-frame {
  position: relative;
  width: 215px;
  height: 215px;
  flex-shrink: 0;
  filter: drop-shadow(0 16px 28px rgba(0, 0, 0, 0.65));
}
.wheel-pointer {
  position: absolute;
  top: -10px;
  left: 50%;
  transform: translateX(-50%);
  color: #fde047;
  font-size: 20px;
  z-index: 2;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.9);
}
.roulette-svg {
  width: 100%;
  height: 100%;
  transition: transform 1.25s cubic-bezier(0.15, 0.85, 0.22, 1);
}
.roulette-info-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.roulette-status-card {
  width: 270px;
  padding: 14px 18px;
  border-radius: 16px;
  background: rgba(10, 14, 19, 0.78);
  border: 1px solid rgba(212, 175, 55, 0.45);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
}
.status-tag { font-size: 10px; font-weight: 800; letter-spacing: 1.6px; color: #f5d77f; }
.winning-ball {
  width: 62px;
  height: 62px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  font-weight: 900;
  color: #fff;
  border: 3px solid #d4af37;
}
.winning-ball.idle { background: #1e293b; color: #f5d77f; }
.winning-ball.red { background: #b91c1c; }
.winning-ball.black { background: #111827; }
.winning-ball.green { background: #15803d; }
.status-sub { margin: 0; font-size: 12px; color: #cbd5e1; line-height: 1.35; }

.history-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.48);
  border: 1px solid rgba(212, 175, 55, 0.35);
}
.history-label { font-size: 10px; font-weight: 800; letter-spacing: 1px; color: #f5d77f; }
.history-items { display: flex; gap: 5px; }
.history-pill {
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 800;
  color: #fff;
}
.history-pill.red { background: #b91c1c; }
.history-pill.black { background: #1f2937; border: 1px solid #4b5563; }
.history-pill.green { background: #15803d; }

/* 슬롯 */
.slot-cabinet {
  width: min(540px, 100%);
  padding: 24px 28px;
  border-radius: 22px;
  background: linear-gradient(180deg, #271525 0%, #110a12 100%);
  border: 2px solid #d4af37;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.65);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}
.slot-marquee {
  font-size: 15px;
  font-weight: 900;
  letter-spacing: 2px;
  color: #fde047;
  text-shadow: 0 0 12px rgba(253, 224, 71, 0.45);
}
.reels-window {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  padding: 16px;
  border-radius: 14px;
  background: #06070a;
  border: 2px solid rgba(212, 175, 55, 0.55);
}
.reel-cell {
  height: 122px;
  border-radius: 12px;
  background: linear-gradient(180deg, #1e293b 0%, #f8fafc 16%, #ffffff 50%, #e2e8f0 84%, #1e293b 100%);
  color: #0f172a;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
}
.reel-emoji { font-size: 42px; line-height: 1; }
.reel-name { font-size: 10px; font-weight: 800; color: #334155; }
.reel-cell.spinning .reel-emoji { filter: blur(2px); transform: scaleY(1.15); }
.reel-cell.win { box-shadow: 0 0 24px rgba(253, 224, 71, 0.85); }
.paytable { display: flex; gap: 14px; font-size: 12px; color: #f5d77f; font-weight: 700; }
.slot-footer-text { font-size: 14px; font-weight: 700; color: #f8e3a1; letter-spacing: 1px; }

/* 바카라 */
.baccarat-stage {
  width: min(700px, 100%);
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 22px;
}
.baccarat-side {
  padding: 24px 18px;
  border-radius: 20px;
  background: rgba(10, 14, 19, 0.72);
  border: 2px solid rgba(255, 255, 255, 0.14);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  transition: transform 0.25s, border-color 0.25s;
}
.baccarat-side.player { border-color: rgba(59, 130, 246, 0.55); }
.baccarat-side.banker { border-color: rgba(239, 68, 68, 0.55); }
.baccarat-side.winner {
  border-color: #fde047;
  box-shadow: 0 0 28px rgba(253, 224, 71, 0.35);
  transform: scale(1.03);
}
.side-title { font-size: 16px; font-weight: 900; letter-spacing: 2px; color: #f8fafc; }
.score-circle {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  border: 2px solid #d4af37;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 34px;
  font-weight: 900;
  color: #fde047;
}
.card-row { display: flex; gap: 8px; }
.playing-card {
  width: 52px;
  height: 74px;
  border-radius: 7px;
  background: #ffffff;
  color: #0f172a;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
}
.playing-card.red { color: #dc2626; }
.card-rank { font-size: 16px; line-height: 1; }
.card-suit { font-size: 19px; line-height: 1.1; }
.baccarat-vs {
  padding: 10px 16px;
  border-radius: 999px;
  background: rgba(212, 175, 55, 0.2);
  border: 1px solid #d4af37;
  color: #fde047;
  font-weight: 900;
  letter-spacing: 1.5px;
}
</style>