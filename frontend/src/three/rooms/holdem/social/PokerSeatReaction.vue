<script setup>
import { computed, inject, nextTick, ref, watch } from 'vue';
import { pokerSocialKey } from './usePokerSocial.js';

const props = defineProps({ seat: Object, control: Boolean });
const { canSend, reactions, choices, sendReaction } = inject(pokerSocialKey);
const reaction = computed(() => reactions.value.get(props.seat?.playerId));
const open = ref(false);
const sending = ref(false);
const error = ref('');
const button = ref(null);
const picker = ref(null);

function close(restoreFocus = false) {
  open.value = false;
  if (restoreFocus) button.value?.focus();
}

function toggle() {
  if (open.value) return close();
  open.value = true;
  error.value = '';
}

async function select(emoji) {
  if (sending.value) return;
  sending.value = true;
  error.value = await sendReaction(emoji);
  sending.value = false;
  if (!error.value) close(true);
}

watch(canSend, value => { if (!value) close(); });
watch(open, async (value, _, cleanup) => {
  if (!value) return;
  const outside = event => {
    if (!button.value?.contains(event.target) && !picker.value?.contains(event.target)) close();
  };
  document.addEventListener('pointerdown', outside, true);
  cleanup(() => document.removeEventListener('pointerdown', outside, true));
  await nextTick();
  if (open.value) picker.value?.querySelector('button')?.focus();
});
</script>

<template>
  <span v-if="reaction || (control && canSend)" class="seat-social" :class="{ 'has-control': control }" @keydown.stop>
    <button
      v-if="control && canSend" ref="button" type="button" class="reaction-trigger"
      aria-label="내 자리 감정표현" :aria-expanded="open" @click.stop="toggle"
      @keydown.esc.prevent="close(true)"
    >😊</button>
    <span v-if="reaction" :key="reaction" class="reaction-bubble" role="img" :aria-label="'감정표현 ' + reaction">
      {{ reaction }}
    </span>
    <span v-if="open" ref="picker" class="reaction-picker" role="group" aria-label="감정표현 선택"
      @keydown.esc.prevent="close(true)">
      <button v-for="choice in choices" :key="choice.emoji" type="button"
        :aria-label="choice.label" :title="choice.label" :disabled="sending" @click.stop="select(choice.emoji)"
      >{{ choice.emoji }}</button>
      <span v-if="error" class="reaction-error" role="status">{{ error }}</span>
    </span>
  </span>
</template>

<style scoped>
.seat-social { position: absolute; inset: 0 auto auto 0; z-index: 6; font: 13px/1.2 system-ui, sans-serif; }
.seat-social.has-control { display: inline-flex; position: relative; align-items: center; vertical-align: middle; }
.reaction-trigger, .reaction-picker button {
  display: grid; place-items: center; width: 28px; height: 26px; padding: 0;
  border: 1px solid #9e7d43; background: #292016; color: #f3d793; border-radius: 6px; cursor: pointer;
}
.reaction-bubble {
  position: absolute; top: -21px; left: -9px; pointer-events: none;
  display: grid; place-items: center; min-width: 34px; min-height: 34px; padding: 2px;
  border: 1px solid #c3974d; border-radius: 12px; background: #191612; font-size: 23px;
  animation: poker-reaction-in .18s ease-out;
}
.has-control .reaction-bubble { top: -38px; left: 0; }
.reaction-picker {
  position: absolute; z-index: 2; left: 50%; bottom: calc(100% + 7px); transform: translateX(-50%);
  display: grid; grid-template-columns: repeat(6, 28px); gap: 3px; padding: 6px;
  border: 1px solid #9e7d43; background: #191612; border-radius: 8px; box-shadow: 0 3px 12px #0008;
}
.reaction-error { grid-column: 1 / -1; color: #ffbc98; font-size: 11px; }
@keyframes poker-reaction-in { from { opacity: 0; transform: translateY(5px) scale(.85); } }
@media(prefers-reduced-motion: reduce) { .reaction-bubble { animation: none; } }
</style>
