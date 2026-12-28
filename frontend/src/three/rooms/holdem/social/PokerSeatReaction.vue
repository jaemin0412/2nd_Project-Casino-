<script setup>
import { computed, inject } from 'vue';
import { pokerSocialKey } from './usePokerSocial.js';
import { findEmote } from './pokerEmotes.js';
import PokerEmoteArt from './PokerEmoteArt.vue';

const props = defineProps({ seat: Object, own: Boolean });
const { reactions } = inject(pokerSocialKey);
const reaction = computed(() => {
  if (!props.own && props.seat?.isHuman) return undefined;
  return reactions.value.get(String(props.seat?.playerId ?? ''));
});
const emote = computed(() => findEmote(reaction.value?.emoji));
</script>

<template>
  <span v-if="reaction" :key="reaction.id" class="reaction-bubble" :class="{ 'reaction-own': own }" :role="own ? 'status' : 'img'"
      :aria-label="own ? undefined : emote?.label ?? '감정표현'">
    <PokerEmoteArt v-if="emote" :emote="emote" />
    <span v-else>{{ reaction.emoji }}</span>
    <small v-if="own">보냄 · {{ emote?.label ?? '감정표현' }}</small>
  </span>
</template>

<style scoped>
.reaction-bubble {
  position: absolute; z-index: 7; bottom: calc(100% + 5px); left: 0;
  pointer-events: none; display: grid; place-items: center; width: 84px; height: 84px;
  padding: 4px; box-sizing: border-box; border: 1px solid #c3974d; border-radius: 13px;
  background: #fff4df; color: #44311c; box-shadow: 0 6px 22px #0008; font-size: 23px;
  animation: poker-reaction-in 2s both;
}
.reaction-bubble::after {
  content: ''; position: absolute; bottom: -5px; left: 14px; background: inherit;
  border: solid #c3974d; border-width: 0 1px 1px 0; width: 8px; height: 8px; transform: rotate(45deg);
}
.reaction-own { width: 96px; height: 105px; grid-template-rows: minmax(0, 1fr) auto; }
.reaction-own small { font: 700 11px/1.1 system-ui, sans-serif; white-space: nowrap; padding-bottom: 3px; }
@keyframes poker-reaction-in {
  0% {opacity: 0; transform: translateY(7px) scale(.8);}
  13% {opacity: 1; transform: scale(1.06);}
  20%,85% {opacity: 1; transform: scale(1);}
  100% {opacity: 0; transform: translateY(-9px) scale(.95);}
}
@media(prefers-reduced-motion: reduce) { .reaction-bubble { animation: none; } }
</style>

<style>
.own-emote-anchor { position: relative; width: 0; height: 0; margin-inline: auto; z-index: 15; }
.own-emote-anchor .reaction-own { left: -48px; }
.own-emote-anchor .reaction-own::after { left: 42px; }
</style>
