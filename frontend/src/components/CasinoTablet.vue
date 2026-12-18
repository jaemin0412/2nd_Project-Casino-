<script setup>
import { onMounted, onBeforeUnmount } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  activeTab: { type: String, default: 'RANKING' }, // 'RANKING' | 'EXCHANGE' | 'MISSIONS' | 'SHOP'
  chips: { type: Number, default: 0 },
  nickname: { type: String, default: '' },
  vipTierName: { type: String, default: 'Bronze Lounge' },
  bonusClaimed: { type: Boolean, default: false },
  bonusBusy: { type: Boolean, default: false }
});

const emit = defineEmits(['close', 'change-tab', 'claim-bonus']);

const TABS = [
  { id: 'RANKING', icon: '🏆', label: '명예의 전당' },
  { id: 'EXCHANGE', icon: '💱', label: '칩 환전소' },
  { id: 'MISSIONS', icon: '🎯', label: '일일 미션' },
  { id: 'SHOP', icon: '💎', label: 'VIP 부티크' },
];

function onKeyDown(e) {
  if (props.visible && e.code === 'Escape') {
    emit('close');
  }
}

onMounted(() => window.addEventListener('keydown', onKeyDown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeyDown));

</script>

<template>
  <Transition name="tablet-pop">
    <div v-if="visible" class="tablet-backdrop" @click.self="$emit('close')">
      <div class="tablet-frame">
        <!-- 태블릿 상단 상태바 -->
        <header class="tablet-statusbar">
          <div class="status-left">
            <span class="brand-dot"></span>
            <strong>CASH-NO OS</strong>
            <span class="os-ver">VIP TABLET v2.5</span>
          </div>
          <div class="status-right">
            <span class="tier-pill">{{ vipTierName }}</span>
            <span class="user-pill">{{ nickname }}</span>
            <span class="chip-pill">CHIPS <strong>{{ chips.toLocaleString() }}</strong></span>
            <button class="close-btn" @click="$emit('close')">✕</button>
          </div>
        </header>

        <!-- 태블릿 본문 (좌측 앱 독 + 우측 콘텐츠) -->
        <div class="tablet-body">
          <aside class="tablet-sidebar">
            <button
              v-for="tab in TABS"
              :key="tab.id"
              class="nav-app"
              :class="{ active: activeTab === tab.id }"
              @click="$emit('change-tab', tab.id)"
            >
              <span class="app-icon">{{ tab.icon }}</span>
              <span class="app-label">{{ tab.label }}</span>
            </button>

            <div class="sidebar-spacer"></div>

            <button
  type="button"
  class="bonus-app"
  :disabled="bonusClaimed || bonusBusy"
  @click="$emit('claim-bonus')"
>
  <span>🎁</span>
  <span>{{ bonusClaimed ? '오늘 보너스 수령 완료' : bonusBusy ? '확인 중…' : '일일 보너스' }}</span>
</button>
          </aside>

          <main class="tablet-content">
            <slot v-if="activeTab === 'RANKING'" name="ranking" />
            <slot v-else-if="activeTab === 'EXCHANGE'" name="exchange" />
            <slot v-else-if="activeTab === 'MISSIONS'" name="missions" />
            <slot v-else-if="activeTab === 'SHOP'" name="shop" />
          </main>
        </div>

        <!-- 태블릿 하단 홈 바 -->
        <footer class="tablet-homebar">
          <div class="home-indicator"></div>
        </footer>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.tablet-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(3, 5, 8, 0.78);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 80;
}

.tablet-frame {
  width: min(1020px, 92vw);
  height: min(680px, 86vh);
  background: #090d14;
  border-radius: 28px;
  border: 6px solid #1e293b;
  box-shadow:
    0 0 0 2px rgba(212, 175, 55, 0.55),
    0 28px 80px rgba(0, 0, 0, 0.9);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.tablet-statusbar {
  height: 52px;
  padding: 0 22px;
  background: linear-gradient(90deg, #0c121c, #111827);
  border-bottom: 1px solid rgba(212, 175, 55, 0.25);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.status-left, .status-right {
  display: flex;
  align-items: center;
  gap: 10px;
}
.brand-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #facc15;
  box-shadow: 0 0 10px #facc15;
}
.status-left strong {
  color: #f5d77f;
  letter-spacing: 1.5px;
  font-size: 14px;
}
.os-ver {
  font-size: 11px;
  color: #64748b;
}
.tier-pill {
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(168, 85, 247, 0.16);
  border: 1px solid rgba(192, 132, 252, 0.45);
  color: #e9d5ff;
  font-size: 11px;
  font-weight: 700;
}
.user-pill {
  font-size: 12px;
  color: #cbd5e1;
}
.chip-pill {
  padding: 5px 12px;
  border-radius: 999px;
  background: rgba(212, 175, 55, 0.14);
  border: 1px solid rgba(212, 175, 55, 0.45);
  color: #cbd5e1;
  font-size: 12px;
}
.chip-pill strong {
  color: #fde047;
  margin-left: 4px;
}
.close-btn {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.06);
  color: #e2e8f0;
  cursor: pointer;
}
.close-btn:hover {
  background: rgba(239, 68, 68, 0.35);
  border-color: #f87171;
}

.tablet-body {
  flex: 1;
  display: grid;
  grid-template-columns: 185px 1fr;
  min-height: 0;
}

.tablet-sidebar {
  padding: 16px 12px;
  background: #070a10;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.nav-app {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid transparent;
  background: transparent;
  color: #94a3b8;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  text-align: left;
  transition: all 0.15s;
}
.nav-app:hover {
  background: rgba(255, 255, 255, 0.05);
  color: #f8fafc;
}
.nav-app.active {
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.22), rgba(212, 175, 55, 0.08));
  border-color: rgba(212, 175, 55, 0.55);
  color: #fde047;
}
.app-icon { font-size: 18px; }
.sidebar-spacer { flex: 1; }

.bonus-app {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 11px;
  border-radius: 12px;
  border: 1px solid rgba(74, 222, 128, 0.45);
  background: rgba(22, 163, 74, 0.16);
  color: #bbf7d0;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
}
.bonus-app:disabled {
  opacity: .45;
  cursor: default;
}
.bonus-app:not(:disabled):hover {
  background: rgba(22, 163, 74, 0.28);
}

.tablet-content {
  padding: 20px 24px;
  overflow-y: auto;
  background: radial-gradient(circle at top right, rgba(212, 175, 55, 0.06), transparent 55%);
}

.tablet-homebar {
  height: 20px;
  background: #070a10;
  display: flex;
  align-items: center;
  justify-content: center;
}
.home-indicator {
  width: 110px;
  height: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.22);
}

.tablet-pop-enter-active {
  animation: tabletUp 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}
.tablet-pop-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.tablet-pop-leave-to {
  opacity: 0;
  transform: translateY(20px) scale(0.97);
}
@keyframes tabletUp {
  from { opacity: 0; transform: translateY(28px) scale(0.95); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
</style>