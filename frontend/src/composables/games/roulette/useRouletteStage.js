import { computed, ref, watch, onUnmounted } from 'vue';
import { WHEEL_NUMBERS, roulettePocketColor } from '../../../games/roulette/wheelNumbers.js';
export function useRouletteStage(props) {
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

    const fill = roulettePocketColor(num);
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
return { rouletteSectors, wheelRotation, rouletteBadgeTone, recentHistory };
}
