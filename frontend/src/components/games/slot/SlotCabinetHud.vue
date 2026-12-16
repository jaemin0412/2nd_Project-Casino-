<template>
  <div class="slot-cabinet-hud">
    <button class="leave" type="button" @click="emit('exit')">일어서기</button>
    <aside v-if="paytable" class="slot-paytable" aria-label="슬롯 족보">
      <h2>족보</h2>
      <dl>
        <div v-for="[label, payout] in paytable.rows" :key="label"><dt>{{ label }}</dt><dd>{{ payout }}</dd></div>
      </dl>
      <p v-if="paytable.note">{{ paytable.note }}</p>
    </aside>
    <Transition>
      <section v-if="showResult && lastResult && !playing" class="slot-result"
        :class="{ won: lastResult.isWin }" role="status">
        <div v-if="lastResult.isWin" class="slot-fireworks" aria-hidden="true">
          <i v-for="(spark, index) in sparks" :key="index" :style="spark"></i>
        </div>
        <strong>RESULT</strong>
        <span v-if="lastResult.isWin" class="slot-congratulations">CONGRATULATIONS!</span>
        <span v-else>미적중</span>
        <small>{{ lastResult.headline }}</small>
      </section>
    </Transition>
    <div class="slot-bet-dock" aria-label="슬롯 베팅">
      <div class="slot-amount">
        <strong>{{ theme?.name }}</strong>
        <span>{{ betAmount.toLocaleString() }}칩</span>
      </div>
      <div class="slot-chips" aria-label="베팅 칩">
        <button v-for="chip in CHIP_DENOMS" :key="chip.value" type="button"
          :class="['shared-chip', 'chip-' + chip.value, { selected: betAmount === chip.value }]"
          :disabled="playing" :aria-pressed="betAmount === chip.value" @click="selectChip(chip.value)">
          {{ chip.value.toLocaleString() }}
        </button>
      </div>
      <button type="button" class="spin"  :disabled="playing || cameraActive" @click="submitPlay">
        {{ playing ? '스핀 중…' : cameraActive ? '손동작 모드' : lever ? '레버 당기기' : '스핀' }}
      </button>
      <button type="button" class="audio" @click="toggleMute">{{ isMuted ? '음소거 해제' : '음소거' }}</button>
    </div>
    <SlotCabinetGesture :key="machineId" :playing="playing" :lever="lever" head-look :machine-id="machineId" @look="emit('look', $event)" @lever-pull="emit('lever-pull', $event)" @move-chip="moveChip" @spin="submitPlay" @camera-active="cameraActive = $event" />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { slotPaytables } from '../../../games/slot/paytable.js';
import { slotMachineThemes } from '../../../games/slot/machineThemes.js';
import SlotCabinetGesture from './SlotCabinetGesture.vue';
import '../common/chipVisual.css';

const props = defineProps({ state: { type: Object, required: true }, machineId: String, playing: Boolean, lastResult: Object });
const emit = defineEmits(['look', 'exit', 'lever-pull']);
const { betAmount, CHIP_DENOMS, selectChip, submitPlay, isMuted, toggleMute } = props.state;
const cameraActive = ref(false);
const theme = computed(() => slotMachineThemes[props.machineId]);
const lever = computed(() => props.machineId === 'slot-left-1');

function moveChip(direction) {
  if (props.playing) return;
  const current = CHIP_DENOMS.findIndex(({ value }) => value === betAmount.value);
  const index = Math.max(0, Math.min(CHIP_DENOMS.length - 1, current + direction));
  const next = CHIP_DENOMS[index].value;
  if (betAmount.value !== next) selectChip(next);
}
const paytable = computed(() => slotPaytables[props.machineId]);
const showResult = ref(false);
const sparkColors = ['#ffe49a', '#ffb857', '#fff4d7', '#d9f8b0', '#ffc7d2'];
const sparks = Array.from({ length: 36 }, (_, index) => {
  const angle = index * Math.PI * 2 / 18 + (index >= 18 ? .12 : 0);
  const radius = 125 + (index % 6) * 22;
  return {
    '--spark-x': Math.round(Math.cos(angle) * radius) + 'px',
    '--spark-y': Math.round(Math.sin(angle) * radius) + 'px',
    '--spark-color': sparkColors[index % sparkColors.length],
    '--spark-delay': (index >= 18 ? 220 : index % 3 * 38) + 'ms',
  };
});
let resultTimer;
watch(() => props.lastResult, (result) => {
  clearTimeout(resultTimer);
  showResult.value = Boolean(result);
  if (result) resultTimer = setTimeout(() => { showResult.value = false; }, 4200);
});
onBeforeUnmount(() => clearTimeout(resultTimer));
</script>

<style scoped>
.slot-bet-dock, .slot-result, .leave {
  position: fixed;
  z-index: 39;
  background: #17151aed;
  color: #fff0cc;
  border: 1px solid #a78652;
  border-radius: 11px;
}
.slot-bet-dock {
  left: 50%;
  bottom: 18px;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(6px, 1.2vw, 16px);
  padding: 9px 14px;
  width: max-content;
  max-width: calc(100% - 22px);
  flex-wrap: wrap;
}
.slot-amount { display: grid; gap: 3px; font-size: .77rem; color: #ecd19a; }
.slot-chips { display: flex; gap: 5px; }
.slot-chips button { width: clamp(34px, 5vw, 47px); height: clamp(34px, 5vw, 47px); font-size: .75rem; }
.slot-chips .selected { outline: 2px solid #f7dfa2; }
 .slot-paytable {
  position: fixed;
  z-index: 37;
  inset: 115px auto auto 14px;
  width: min(172px, 29vw);
  max-height: 56dvh;
  overflow: auto;
  padding: 10px 12px;
  box-sizing: border-box;
  border: 1px solid #aa8e657a;
  border-radius: 10px;
  color: #f5e8ce;
  background: #17151ac2;
  font-size: clamp(.61rem, 1.1vw, .79rem);
}
.slot-paytable h2 { font: 700 1rem Georgia, serif; color: #f3d893; margin: 0 0 7px; }
.slot-paytable dl { margin: 0; }
.slot-paytable dl > div { display: flex; justify-content: space-between; gap: 5px; padding: 4px 0; border-top: 1px solid #cfa45b29; }
.slot-paytable dd { margin: 0; color: #ffdea0; text-align: right; }
.slot-paytable p { margin: 8px 0 0; color: #e5d6b7; }
.slot-result {
  z-index: 46;
  top: 45%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: grid;
  justify-items: center;
  gap: 8px;
  width: min(320px, 75vw);
  padding: 20px;
  text-align: center;
  pointer-events: none;
  box-shadow: 0 14px 42px #000a;
  background: radial-gradient(ellipse at 50% 5%, #344052f2, #141823f5);
}
.slot-result.won { background: radial-gradient(ellipse at 50% 5%, #5b4125f5, #1c171cf5); border-color: #e4bd70; }
.slot-result strong { font: italic 800 2rem Georgia, serif; letter-spacing: .14em; color: #a8c9e7; }
.slot-result.won strong { color: #ffe49e; text-shadow: 0 0 16px #ffc56d9e; }
.slot-congratulations {
  color: #fff0b3;
  font: 800 clamp(.92rem, 3vw, 1.25rem)/1.25 Georgia, serif;
  letter-spacing: .06em;
}
.slot-fireworks {
  position: absolute;
  left: 50%;
  top: 50%;
  pointer-events: none;
}
.slot-fireworks i {
  position: absolute;
  width: 5px;
  height: 10px;
  border-radius: 60%;
  background: var(--spark-color);
  box-shadow: 0 0 9px var(--spark-color);
  opacity: 0;
  animation: slot-firework 980ms cubic-bezier(.13, .62, .27, .98) var(--spark-delay) both;
}
@keyframes slot-firework {
  0% { opacity: 0; transform: translate(0, 0) scale(.35); }
  18% { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--spark-x), var(--spark-y)) rotate(140deg) scale(.35); }
}
@media (prefers-reduced-motion: reduce) {
  .slot-fireworks { display: none; }
}
.v-enter-active, .v-leave-active { transition: opacity .26s ease; }
.v-enter-from, .v-leave-to { opacity: 0; }
.leave { top: 69px; left: 16px; }
.leave, .spin, .audio { cursor: pointer; padding: 8px 12px; font-weight: 700; }
.spin { border: 1px solid #f6d893; border-radius: 8px; background: linear-gradient(#ffe6ae,#c68c3e); color: #251808; }
.audio { border: 1px solid #947351; border-radius: 7px; background: #2e2228; color: #fff0cc; }
button:disabled { opacity: .54; cursor: wait; }
</style>
