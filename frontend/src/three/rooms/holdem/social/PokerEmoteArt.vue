<script setup>
defineProps({ emote: { type: Object, required: true } });
</script>

<template>
  <span class="poker-emote-art" :data-motion="emote.motion">
    <img :src="emote.image" alt="" draggable="false" />
    <i aria-hidden="true"></i>
  </span>
</template>

<style>
.poker-emote-art { position: relative; display: block; width: 100%; height: 100%; }
.poker-emote-art img { display: block; width: 100%; height: 100%; object-fit: contain; transform-origin: center 85%; }
.poker-emote-art i { position: absolute; inset: 12% 5%; pointer-events: none; opacity: 0; }
:is(.poker-emote-choice:hover, .poker-emote-choice:focus-visible, .reaction-bubble) .poker-emote-art img {
  animation: var(--emote-motion, none) .85s .08s both;
}
.reaction-bubble .poker-emote-art img { animation-delay: .35s !important; }
.poker-emote-art[data-motion="laugh"] { --emote-motion: emote-laugh; }
.poker-emote-art[data-motion="shock"] { --emote-motion: emote-shock; }
.poker-emote-art[data-motion="sad"] { --emote-motion: emote-sad; }
.poker-emote-art[data-motion="angry"] { --emote-motion: emote-angry; }
.poker-emote-art[data-motion="cool"] { --emote-motion: emote-cool; }
.poker-emote-art[data-motion="suspect"] { --emote-motion: emote-suspect; }
.poker-emote-art[data-motion="respect"] { --emote-motion: emote-respect; }
.poker-emote-art[data-motion="surrender"] { --emote-motion: emote-surrender; }
.poker-emote-art[data-motion="win"] { --emote-motion: emote-win; }
.poker-emote-art[data-motion="dare"] { --emote-motion: emote-dare; }
.poker-emote-art[data-motion="tease"] { --emote-motion: emote-tease; }
:is(.reaction-bubble,.poker-emote-choice:hover) .poker-emote-art[data-motion="win"] i {
  background: radial-gradient(circle at 10% 30%,#f6ae20 0 5%,transparent 6%), radial-gradient(circle at 90% 50%,#ecc466 0 5%,transparent 6%), radial-gradient(circle at 80% 11%,#f6ae20 0 6%,transparent 7%);
  animation: emote-sparks .9s .35s both;
}
@keyframes emote-sparks { 35% { opacity: 1; transform: scale(1.25) translateY(-8px); } }
@keyframes emote-laugh { 20%,60% {transform: rotate(-16deg) scaleY(.92)} 40%,80% {transform: rotate(8deg) translateY(-4%)} }
@keyframes emote-shock { 25% {transform: translateY(-17%) scale(1.1,1.12)} 55% {transform: scale(1.12,.81)} }
@keyframes emote-sad { 45%,75% {transform: translateY(9%) rotate(-9deg) scaleY(.88); filter: saturate(.65)} }
@keyframes emote-angry { 18%,54% {transform: translateX(-5%); filter: sepia(.35) saturate(2.8)} 36%,72% {transform: translateX(5%); filter: saturate(2)} }
@keyframes emote-cool { 35%,75% {transform: rotate(-9deg) scale(1.05); filter: contrast(1.25)} }
@keyframes emote-suspect { 45%,75% {transform: rotate(14deg) scaleX(.9)} }
@keyframes emote-respect { 21%,49%,77% {transform: translateY(-7%) scaleX(.92)} 35%,63% {transform: scaleX(1.05)} }
@keyframes emote-surrender { 35% {transform: rotate(-11deg) translateY(8%)} 70% {transform: rotate(7deg) translateY(6%)} }
@keyframes emote-win { 40% {transform: translateY(-10%) scale(1.08); filter: drop-shadow(0 0 6px #f6ae20)} }
@keyframes emote-dare { 25%,60% {transform: translateX(6%) rotate(8deg)} 42%,75% {transform: rotate(-5deg)} }
@keyframes emote-tease { 30%,70% {transform: skewX(9deg)} 50% {transform: skewX(-9deg)} }
@media (prefers-reduced-motion: reduce) { .poker-emote-art img, .poker-emote-art i { animation: none !important; } }
</style>
