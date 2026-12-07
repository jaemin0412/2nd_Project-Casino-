<script setup>
import { computed } from 'vue';
import { useAuthStore } from '../stores/auth';

defineProps({
  isWalking: { type: Boolean, default: false },
  isTossing: { type: Boolean, default: false },
  isSeated: { type: Boolean, default: false },
});

const auth = useAuthStore();

// 장착 아이템에 따른 3단 입체 그라데이션 팔레트
const handPalette = computed(() => {
  const code = (auth.equippedItems?.HAND_SKIN?.itemCode || '').toUpperCase();
  if (!code) {
    return { light: '#f1c6a0', mid: '#d89b6e', dark: '#9e623c' }; // 자연스러운 피부톤
  }
  if (code.includes('GOLD')) {
    return { light: '#fde68a', mid: '#d4af37', dark: '#785a12' };
  }
  if (code.includes('RED') || code.includes('CRIMSON')) {
    return { light: '#991b1b', mid: '#6b1212', dark: '#380707' }; // 버건디 벨벳 장갑
  }
  if (code.includes('WHITE')) {
    return { light: '#ffffff', mid: '#e2e8f0', dark: '#94a3b8' };
  }
  return { light: '#3f3f46', mid: '#1f2937', dark: '#09090b' }; // 블랙 가죽 장갑
});

const hasWatch = computed(() => !!auth.equippedItems?.WATCH);
const hasRing = computed(() => !!auth.equippedItems?.RING);

const chipColors = computed(() => {
  const code = (auth.equippedItems?.CHIP_SKIN?.itemCode || '').toUpperCase();
  if (code.includes('GOLD')) return { main: '#eab308', dark: '#854d0e', accent: '#fef08a' };
  if (code.includes('DIAMOND') || code.includes('BLUE')) return { main: '#0284c7', dark: '#0c4a6e', accent: '#bae6fd' };
  if (code.includes('EMERALD')) return { main: '#16a34a', dark: '#14532d', accent: '#bbf7d0' };
  return { main: '#dc2626', dark: '#7f1d1d', accent: '#fecaca' };
});
</script>

<template>
  <div
    class="fp-hands-layer"
    :class="{ walking: isWalking && !isSeated, seated: isSeated }"
  >
    <!-- 왼손 -->
    <div class="hand-slot left-hand">
      <svg viewBox="0 0 360 280" class="hand-svg">
        <defs>
          <linearGradient id="handGradL" x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" :stop-color="handPalette.light" />
            <stop offset="55%" :stop-color="handPalette.mid" />
            <stop offset="100%" :stop-color="handPalette.dark" />
          </linearGradient>
          <linearGradient id="suitGradL" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#1e293b" />
            <stop offset="60%" stop-color="#0f172a" />
            <stop offset="100%" stop-color="#020617" />
          </linearGradient>
          <linearGradient id="cuffGradL" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="100%" stop-color="#cbd5e1" />
          </linearGradient>
          <linearGradient id="goldMetalL" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fef08a" />
            <stop offset="50%" stop-color="#d4af37" />
            <stop offset="100%" stop-color="#854d0e" />
          </linearGradient>
        </defs>

        <!-- 턱시도 소매 & 셔츠 커프스 -->
        <path d="M-20,290 L82,152 L176,198 L108,290 Z" fill="url(#suitGradL)" />
        <path d="M76,160 L102,132 L184,178 L162,204 Z" fill="url(#cuffGradL)" />
        <circle cx="152" cy="180" r="4.5" fill="url(#goldMetalL)" />

        <!-- 손목시계 (WATCH 장착 시) -->
        <g v-if="hasWatch" transform="translate(128, 144) rotate(29)">
          <rect x="-32" y="-10" width="64" height="20" rx="5" fill="url(#goldMetalL)" />
          <ellipse cx="0" cy="0" rx="18" ry="15" fill="#090d16" stroke="url(#goldMetalL)" stroke-width="4.5" />
          <line x1="0" y1="0" x2="0" y2="-8" stroke="#fef08a" stroke-width="1.8" stroke-linecap="round" />
          <line x1="0" y1="0" x2="7" y2="3" stroke="#f8fafc" stroke-width="1.5" stroke-linecap="round" />
          <circle cx="0" cy="0" r="2" fill="#facc15" />
        </g>

        <!-- 왼손: 손등 + 자연스럽게 구부러진 4손가락 + 엄지 -->
        <!-- 새끼·약지·중지 (안쪽 그림자 레이어) -->
        <path d="M185,82 C208,76 226,86 222,98 C218,108 198,108 182,104 Z" :fill="handPalette.dark" />
        <path d="M174,72 C202,62 228,72 226,86 C224,98 198,98 176,94 Z" :fill="handPalette.mid" />
        <!-- 손등 + 검지 -->
        <path
          d="M112,134 C124,104 148,78 178,68 C204,60 226,68 224,80 C222,90 202,92 184,96 L196,110 L168,162 Z"
          fill="url(#handGradL)"
        />
        <!-- 엄지 (앞쪽 레이어) -->
        <path
          d="M158,118 C182,106 214,108 228,120 C236,128 228,140 208,140 C190,140 174,142 162,150 Z"
          fill="url(#handGradL)"
        />
        <!-- 손등 하이라이트 -->
        <path
          d="M126,128 C142,104 162,90 184,84"
          fill="none"
          stroke="#ffffff"
          stroke-width="3"
          stroke-linecap="round"
          opacity="0.22"
        />
      </svg>
    </div>

    <!-- 오른손 (칩 쥐기 + 반지) -->
    <div class="hand-slot right-hand" :class="{ tossing: isTossing }">
      <svg viewBox="0 0 360 280" class="hand-svg">
        <defs>
          <linearGradient id="handGradR" x1="80%" y1="0%" x2="20%" y2="100%">
            <stop offset="0%" :stop-color="handPalette.light" />
            <stop offset="55%" :stop-color="handPalette.mid" />
            <stop offset="100%" :stop-color="handPalette.dark" />
          </linearGradient>
          <linearGradient id="suitGradR" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#1e293b" />
            <stop offset="60%" stop-color="#0f172a" />
            <stop offset="100%" stop-color="#020617" />
          </linearGradient>
          <linearGradient id="cuffGradR" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="100%" stop-color="#cbd5e1" />
          </linearGradient>
          <linearGradient id="goldMetalR" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fef08a" />
            <stop offset="50%" stop-color="#d4af37" />
            <stop offset="100%" stop-color="#854d0e" />
          </linearGradient>
        </defs>

        <!-- 카지노 칩 (입체 두께 포함) -->
        <g transform="translate(124, 96) rotate(-16)">
          <ellipse cx="0" cy="7" rx="34" ry="20" :fill="chipColors.dark" />
          <ellipse cx="0" cy="0" rx="34" ry="20" :fill="chipColors.main" stroke="#f8fafc" stroke-width="2" />
          <ellipse
            cx="0"
            cy="0"
            rx="24"
            ry="14"
            fill="none"
            :stroke="chipColors.accent"
            stroke-width="3.5"
            stroke-dasharray="8 6"
          />
          <ellipse cx="0" cy="0" rx="12" ry="7" fill="#0f172a" stroke="#d4af37" stroke-width="1.5" />
        </g>

        <!-- 턱시도 소매 & 셔츠 커프스 -->
        <path d="M380,290 L278,152 L184,198 L252,290 Z" fill="url(#suitGradR)" />
        <path d="M284,160 L258,132 L176,178 L198,204 Z" fill="url(#cuffGradR)" />
        <circle cx="208" cy="180" r="4.5" fill="url(#goldMetalR)" />

        <!-- 오른손: 손등 + 분리된 손가락 + 엄지 -->
        <path d="M175,82 C152,76 134,86 138,98 C142,108 162,108 178,104 Z" :fill="handPalette.dark" />
        <path d="M186,72 C158,62 132,72 134,86 C136,98 162,98 184,94 Z" :fill="handPalette.mid" />
        <path
          d="M248,134 C236,104 212,78 182,68 C156,60 134,68 136,80 C138,90 158,92 176,96 L164,110 L192,162 Z"
          fill="url(#handGradR)"
        />
        <!-- 엄지 (칩을 쥔 손가락) -->
        <path
          d="M202,118 C178,106 146,108 132,120 C124,128 132,140 152,140 C170,140 186,142 198,150 Z"
          fill="url(#handGradR)"
        />
        <path
          d="M234,128 C218,104 198,90 176,84"
          fill="none"
          stroke="#ffffff"
          stroke-width="3"
          stroke-linecap="round"
          opacity="0.22"
        />

        <!-- 다이아 반지 (RING 장착 시) -->
        <g v-if="hasRing" transform="translate(160, 74) rotate(-20)">
          <rect x="-9" y="-3.5" width="18" height="7" rx="3" fill="url(#goldMetalR)" />
          <polygon points="0,-10 6,-4 0,2 -6,-4" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.2" />
        </g>
      </svg>
    </div>
  </div>
</template>

<style scoped>
.fp-hands-layer {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 15;
  overflow: hidden;
  transition: transform 0.35s ease, opacity 0.35s ease;
}
.fp-hands-layer.seated {
  transform: translateY(55px) scale(0.9);
  opacity: 0.72;
}
.hand-slot {
  position: absolute;
  bottom: -26px;
  width: min(330px, 31vw);
  filter: drop-shadow(0 18px 26px rgba(0, 0, 0, 0.75));
  animation: idleBreath 3.4s ease-in-out infinite;
}
.left-hand {
  left: 5vw;
}
.right-hand {
  right: 5vw;
  animation-delay: 0.45s;
}
.fp-hands-layer.walking .hand-slot {
  animation: walkBob 0.52s ease-in-out infinite;
}
.fp-hands-layer.walking .right-hand {
  animation-delay: 0.26s;
}
.right-hand.tossing {
  animation: chipToss 0.48s cubic-bezier(0.22, 1, 0.36, 1) !important;
}
.hand-svg {
  width: 100%;
  height: auto;
  display: block;
}

@keyframes idleBreath {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}
@keyframes walkBob {
  0%, 100% { transform: translate(0, 0) rotate(0deg); }
  50% { transform: translate(5px, -14px) rotate(1.2deg); }
}
@keyframes chipToss {
  0% { transform: translate(0, 0) scale(1); }
  45% { transform: translate(-45px, -65px) scale(0.92) rotate(-10deg); }
  100% { transform: translate(0, 0) scale(1); }
}
</style>