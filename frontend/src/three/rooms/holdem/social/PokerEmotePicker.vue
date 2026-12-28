<script setup>
import { computed, inject, nextTick, onScopeDispose, ref, watch } from 'vue';
import { pokerSocialKey } from './usePokerSocial.js';
import { emotesByPack, legacyReactions, packs } from './pokerEmotes.js';
import PokerEmoteArt from './PokerEmoteArt.vue';

const props = defineProps({ firstPack: { type: String, default: 'trump' } });
const { canSend, choices, roomId, sendReaction, emoteBlockedSeconds, emoteVolume, setEmoteVolume } = inject(pokerSocialKey);
const tabs = computed(() => [props.firstPack, ...Object.keys(packs).filter(pack => pack !== props.firstPack)]);
const pack = ref(props.firstPack);
const trigger = ref(null);
const panel = ref(null);
const open = ref(false);
const pending = ref(false);
const error = ref('');
const position = ref({});
const available = computed(() => new Set(choices.value.map(choice => choice.emoji)));
const hasCustomEmotes = computed(() => choices.value.some(choice => !Object.values(legacyReactions).includes(choice.emoji)));
const currentChoices = computed(() => {
  const supported = available.value;
  return emotesByPack[pack.value].map(emote => ({
    ...emote, wireId: supported.has(emote.id) ? emote.id : supported.has(legacyReactions[emote.motion]) ? legacyReactions[emote.motion] : undefined,
  }));
});

function close(restoreFocus = false) {
  open.value = false;
  if (restoreFocus) trigger.value?.focus();
}

function place() {
  const bounds = trigger.value.getBoundingClientRect();
  const width = Math.min(356, window.innerWidth - 16);
  const left = Math.max(8, Math.min(bounds.right - width, window.innerWidth - width - 8));
  position.value = {
    left: left + 'px', width: width + 'px',
    bottom: window.innerHeight - bounds.top + 10 + 'px',
    maxHeight: Math.max(100, bounds.top - 16) + 'px',
    '--tail': Math.max(12, Math.min(width - 12, bounds.left + bounds.width / 2 - left)) + 'px',
  };
}

function outside(event) {
  if (!trigger.value?.contains(event.target) && !panel.value?.contains(event.target)) close();
}

function onEscape(event) {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  event.stopImmediatePropagation();
  close(true);
}

function removeListeners() {
  document.removeEventListener('pointerdown', outside, true);
  window.removeEventListener('keydown', onEscape, true);
  window.removeEventListener('resize', place);
  window.removeEventListener('scroll', place, true);
}

watch(open, async value => {
  if (!value) return removeListeners();
  document.addEventListener('pointerdown', outside, true);
  window.addEventListener('keydown', onEscape, true);
  window.addEventListener('resize', place);
  window.addEventListener('scroll', place, true);
  await nextTick();
  if (open.value) panel.value?.querySelector('[aria-pressed="true"]')?.focus();
});
watch([roomId, () => props.firstPack], () => {
  close();
  pack.value = props.firstPack;
  error.value = '';
});
watch(emoteBlockedSeconds, seconds => { if (seconds) close(); });
watch(canSend, value => { if (!value) close(); });
onScopeDispose(removeListeners);

async function select(emote) {
  if (pending.value || !emote.wireId) return;
  pending.value = true;
  error.value = '';
  const room = roomId();
  const failure = await sendReaction(emote.wireId);
  pending.value = false;
  if (roomId() !== room) return;
  error.value = failure;
  if (!failure) close(true);
}

function toggle() {
  if (open.value) return close();
  place();
  open.value = true;
}
</script>

<template>
  <button ref="trigger" class="poker-chat-icon" type="button" aria-label="이모티콘"
    :aria-expanded="open" :disabled="!canSend || !!emoteBlockedSeconds" @click="toggle">
    <span v-if="emoteBlockedSeconds">{{ emoteBlockedSeconds }}초</span>
    <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
      <circle cx="12" cy="12" r="9"/><path d="M8 14q4 5 8 0M9 9h.1m5.9 0h.1" stroke-linecap="round"/>
    </svg>
  </button>
  <Teleport to="body">
    <Transition name="poker-emote-picker">
      <section v-if="open" ref="panel" class="poker-emote-panel" :style="position" aria-label="이모티콘 선택" @keydown.stop>
        <div class="poker-emote-content">
          <nav aria-label="캐릭터 팩">
            <button v-for="name in tabs" :key="name" type="button" :aria-pressed="pack === name" @click="pack = name; error = ''">{{ packs[name] }}</button>
          </nav>
          <p v-if="!hasCustomEmotes" class="poker-emote-note">현재 서버에서는 기본 감정표현 6개를 사용할 수 있어요.</p>
          <div class="poker-emote-grid">
            <button v-for="emote in currentChoices" :key="emote.id" type="button" class="poker-emote-choice"
              :disabled="pending || !emote.wireId" @click="select(emote)">
              <PokerEmoteArt :emote="emote" /><span>{{ emote.label }}</span>
            </button>
          </div>
          <label class="poker-emote-volume">이모티콘 음량
            <input type="range" min="0" max="1" step=".1" :value="emoteVolume" @input="setEmoteVolume(Number($event.target.value))" />
            <button type="button" @click="setEmoteVolume(emoteVolume ? 0 : .4)">{{ emoteVolume ? '음소거' : '소리 켜기' }}</button>
          </label>
          <p v-if="error" class="poker-emote-error" role="status">{{ error }}</p>
        </div>
      </section>
    </Transition>
  </Teleport>
</template>

<style scoped>
.poker-emote-panel {
  position: fixed; z-index: 1500; color: #f8e6be; background: #211810;
  border: 1px solid #b99652; border-radius: 12px; box-shadow: 0 8px 26px #0009;
  font: 12px/1.35 system-ui, sans-serif; transform-origin: var(--tail) bottom;
}
.poker-emote-panel::after {
  content: ''; position: absolute; left: var(--tail); bottom: -6px; width: 10px; height: 10px;
  transform: translateX(-50%) rotate(45deg); background: #211810;
  border: solid #b99652; border-width: 0 1px 1px 0;
}
.poker-emote-content { padding: 9px; max-height: inherit; overflow: auto; overscroll-behavior: contain; box-sizing: border-box; }
nav, .poker-emote-volume { display: flex; gap: 5px; }
button { color: inherit; padding: 4px; background: #34271c; border: 1px solid #7e663b; border-radius: 5px; cursor: pointer; font: inherit; }
nav button { flex: 1; }
button[aria-pressed="true"] { background: #e6c477; color: #24190c; }
button:focus-visible { outline: 2px solid #f8dc91; outline-offset: 1px; }
.poker-emote-grid { display: grid; grid-template-columns: repeat(6,minmax(0,1fr)); gap: 4px; margin: 8px 0; }
.poker-emote-choice { min-width: 0; padding: 3px 0; background: #18120e; }
.poker-emote-choice :deep(.poker-emote-art) { aspect-ratio: 1; height: auto; }
.poker-emote-volume { align-items: center; }
.poker-emote-volume input { min-width: 0; flex: 1; accent-color: #e6c477; }
.poker-emote-note { color: #d3bf9a; margin: 6px 0; }
.poker-emote-choice:disabled { opacity: .45; cursor: default; }
.poker-emote-error { color: #ff9f98; margin: 6px 0 0; }
.poker-emote-picker-enter-active, .poker-emote-picker-leave-active { transition: opacity .18s ease, transform .18s ease; }
.poker-emote-picker-enter-from, .poker-emote-picker-leave-to { opacity: 0; transform: translateY(5px) scale(.94); }
@media (max-width: 350px) { .poker-emote-grid { grid-template-columns: repeat(4,minmax(0,1fr)); } }
@media (prefers-reduced-motion: reduce) { .poker-emote-picker-enter-active, .poker-emote-picker-leave-active { transition: none; } }
</style>
