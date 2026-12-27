<template>
  <!-- 우측 상단 GTA 스타일 보유 칩 · 스탯 HUD -->
  <aside v-if="!hidePlayerHud" class="player-hud" :style="hudBorderStyle">
    <div class="hud-top">
      <span class="vip-badge" :class="{ isVip: isVipUser }" :style="vipBadgeStyle">
        <span
          v-if="hudProfile.badgeColor"
          class="vip-dot"
          :style="{ backgroundColor: hudProfile.badgeColor }"
        ></span>
        {{ hudProfile.vipTierName }} TIER
      </span>
      <div class="hud-actions">
        <button
          v-if="isLoggedIn"
          type="button"
          class="hud-action-btn bonus"
          :disabled="hudLoading"
          title="일일 VIP 보너스 받기"
          @click.stop="$emit('daily-bonus')"
        >
          보너스
        </button>
        <button
          v-if="!isLoggedIn"
          type="button"
          class="hud-action-btn login"
          @click.stop="$emit('open-login')"
        >
          로그인
        </button>
        <button
          type="button"
          class="hud-refresh-btn"
          :disabled="hudLoading"
          title="칩·스탯 새로고침"
          @click.stop="$emit('refresh-hud')"
        >
          ↻
        </button>
      </div>
    </div>

    <div class="hud-chip-row">
      <span class="chip-dot">●</span>
      <span class="chip-value">{{ formatNumber(hudProfile.chipBalance) }}</span>
      <span class="chip-unit">CHIPS</span>
      <span v-if="chipDelta !== 0" class="chip-delta" :class="chipDelta > 0 ? 'plus' : 'minus'">
        {{ chipDelta > 0 ? '+' : '' }}{{ formatNumber(chipDelta) }}
      </span>
    </div>

    <div v-if="isLoggedIn" class="hud-profit-row">
      <span class="profit-label">누적 순수익</span>
      <span
        class="profit-value"
        :class="{ plus: hudProfile.totalProfit > 0, minus: hudProfile.totalProfit < 0 }"
      >
        {{ hudProfile.totalProfit > 0 ? '+' : '' }}{{ formatNumber(hudProfile.totalProfit) }}
      </span>
    </div>

    <div class="hud-stats">
      <div class="stat-box">
        <span class="stat-label">RANK</span>
        <span class="stat-value">{{ hudProfile.rank === '-' ? '-' : `#${hudProfile.rank}` }}</span>
      </div>
      <div class="stat-box">
        <span class="stat-label">WIN RATE</span>
        <span class="stat-value">{{ hudProfile.winRate }}%</span>
      </div>
      <div class="stat-box">
        <span class="stat-label">GAMES</span>
        <span class="stat-value">{{ formatNumber(hudProfile.totalGames) }}</span>
      </div>
    </div>

    <div v-if="hudLoading" class="hud-status">서버 동기화 중...</div>
    <div v-else-if="hudNotice" class="hud-status success">{{ hudNotice }}</div>
    <div v-else-if="hudError" class="hud-status error">{{ hudError }}</div>
  </aside>

  <!-- 간편 세션 로그인 모달 -->
  <div v-if="isLoginModalOpen" class="login-backdrop" @click.self="$emit('close-login')">
    <form class="login-modal" @submit.prevent="$emit('submit-login')">
      <h3>CASH-NO CASINO 로그인</h3>
      <p class="login-desc">Spring 세션 인증으로 칩과 스탯을 연동합니다.</p>
      <input v-model.trim="loginForm.email" type="email" placeholder="이메일" required />
      <input v-model="loginForm.password" type="password" placeholder="비밀번호" required />
      <div v-if="loginError" class="login-error">{{ loginError }}</div>
      <div class="login-btns">
        <button type="button" class="btn-cancel" @click="$emit('close-login')">닫기</button>
        <button type="submit" class="btn-submit" :disabled="loginSubmitting">
          {{ loginSubmitting ? '로그인 중...' : '로그인' }}
        </button>
      </div>
    </form>
  </div>

  <!-- 하단 착석 / 상호작용 프롬프트 -->
  <div v-if="seatedZone && !isOverlayOpen" class="interact-prompt seated">
    <span class="key-badge">E</span>
    <span>{{ seatedZone.name }} 착석 중 · 일어서기 (E / Space) · 3인칭 (V 홀드)</span>
    <button type="button" class="open-btn" @click.stop="$emit('stand-up')">일어서기</button>
  </div>

  <div
    v-else-if="nearbyZone && !isOverlayOpen"
    class="interact-prompt"
    :class="{ portal: nearbyZone.type === 'portal' }"
  >
    <span v-if="nearbyZone.type !== 'secret-skin' || nearbyZone.status === 'available'" class="key-badge">E</span>
    <span>
      {{ nearbyZone.name }}
      {{
        nearbyZone.actionLabel || (nearbyZone.type === 'seat'
          ? '앉기'
          : nearbyZone.type === 'portal'
            ? '이동'
            : ['vending', 'billiards', 'test-drive', 'elevator-exit', 'product-sale', 'secret-skin'].includes(nearbyZone.type)
              ? ''
              : '입장')
      }}
    </span>
    <button v-if="nearbyZone.id === 'baccarat'" type="button" class="open-btn"
      @click.stop="$emit('interact', { ...nearbyZone, id: 'baccarat-spectate' })">
      관전하기
    </button>
    <button v-if="nearbyZone.id === 'blackjack'" type="button" class="open-btn"
      @click.stop="$emit('interact', { ...nearbyZone, id: 'blackjack-spectate' })">
      관전하기
    </button>
    <button v-if="nearbyZone.type !== 'secret-skin' || nearbyZone.status === 'available'" type="button" class="open-btn" @click.stop="$emit('interact', nearbyZone)">
      {{
        nearbyZone.actionLabel || (nearbyZone.type === 'seat'
          ? '앉기'
          : nearbyZone.type === 'portal'
            ? '이동'
            : nearbyZone.type === 'test-drive'
              ? '시승하기'
              : nearbyZone.type === 'elevator-exit'
                ? '호출'
                : nearbyZone.type === 'product-sale'
                  ? '상품 보기'
                : nearbyZone.type === 'secret-skin'
                  ? '획득'
                : nearbyZone.type === 'vending' || nearbyZone.type === 'billiards'
              ? '사용'
              : '열기')
      }}
    </button>
  </div>
</template>

<script setup>
defineProps({
  hidePlayerHud: Boolean,
  isLoggedIn: Boolean,
  hudProfile: Object,
  hudLoading: Boolean,
  hudError: String,
  hudNotice: String,
  chipDelta: Number,
  isVipUser: Boolean,
  hudBorderStyle: Object,
  vipBadgeStyle: Object,
  isLoginModalOpen: Boolean,
  loginForm: Object,
  loginSubmitting: Boolean,
  loginError: String,
  seatedZone: Object,
  nearbyZone: Object,
  isOverlayOpen: Boolean,
});

defineEmits([
  'daily-bonus',
  'open-login',
  'close-login',
  'submit-login',
  'refresh-hud',
  'stand-up',
  'interact',
]);

const formatNumber = (val) => Number(val || 0).toLocaleString('ko-KR');
</script>

<style scoped>
.player-hud {
  position: fixed;
  top: 74px;
  right: 22px;
  z-index: 60;
  min-width: 265px;
  padding: 13px 16px;
  background: rgba(13, 14, 20, 0.86);
  border: 1px solid rgba(212, 175, 55, 0.45);
  border-left: 4px solid #d4af37;
  border-radius: 8px;
  color: #f5f5f7;
  backdrop-filter: blur(6px);
  pointer-events: none;
  user-select: none;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
}
.hud-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.vip-badge {
  display: inline-flex; align-items: center; gap: 4px;
  font-size: 0.68rem; font-weight: 800; padding: 2px 8px; border-radius: 4px;
  border: 1px solid transparent; background: rgba(255, 255, 255, 0.14); color: #cfd5df; letter-spacing: 0.4px;
}
.vip-badge.isVip { background: linear-gradient(135deg, #d4af37, #f8e38c); color: #16130e; }
.vip-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
.hud-actions { display: flex; align-items: center; gap: 5px; pointer-events: auto; }
.hud-action-btn, .hud-refresh-btn {
  height: 24px; padding: 0 7px; display: inline-flex; align-items: center; justify-content: center;
  background: rgba(212, 175, 55, 0.18); color: #f5d78e; border: 1px solid rgba(212, 175, 55, 0.5);
  border-radius: 5px; cursor: pointer; font-size: 0.72rem; font-weight: 600;
}
.hud-refresh-btn { width: 24px; padding: 0; font-size: 0.85rem; }
.hud-action-btn:hover:not(:disabled), .hud-refresh-btn:hover:not(:disabled) { filter: brightness(1.18); }
.hud-action-btn:disabled, .hud-refresh-btn:disabled { opacity: 0.5; cursor: default; }
.hud-chip-row { display: flex; align-items: baseline; gap: 6px; margin-bottom: 4px; }
.chip-dot { color: #f5c542; font-size: 0.85rem; }
.chip-value { font-size: 1.45rem; font-weight: 800; font-variant-numeric: tabular-nums; color: #ffe082; }
.chip-unit { font-size: 0.7rem; font-weight: 600; color: #9aa3b2; }
.chip-delta { margin-left: auto; font-size: 0.82rem; font-weight: 700; }
.chip-delta.plus, .profit-value.plus, .hud-status.success { color: #4ade80; }
.chip-delta.minus, .profit-value.minus, .hud-status.error { color: #f87171; }
.hud-profit-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; font-size: 0.72rem; }
.profit-label { color: #8b95a5; }
.profit-value { font-weight: 700; font-variant-numeric: tabular-nums; color: #cbd5e1; }
.hud-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding-top: 8px; border-top: 1px solid rgba(255, 255, 255, 0.12); }
.stat-box { display: flex; flex-direction: column; gap: 2px; }
.stat-label { font-size: 0.64rem; color: #8b95a5; letter-spacing: 0.5px; }
.stat-value { font-size: 0.85rem; font-weight: 700; color: #f3f4f6; }
.hud-status { margin-top: 8px; font-size: 0.72rem; color: #9aa3b2; }
.login-backdrop { position: fixed; inset: 0; z-index: 70; background: rgba(0, 0, 0, 0.68); display: flex; align-items: center; justify-content: center; }
.login-modal {
  width: 320px; padding: 22px; background: #14161f; border: 1px solid rgba(212, 175, 55, 0.55);
  border-radius: 12px; color: #f5f5f7; display: flex; flex-direction: column; gap: 10px;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.6);
}
.login-modal h3 { margin: 0; font-size: 1.05rem; color: #f8e3a1; }
.login-desc { margin: 0 0 4px; font-size: 0.78rem; color: #9aa3b2; }
.login-modal input { padding: 9px 11px; border-radius: 7px; border: 1px solid rgba(255, 255, 255, 0.18); background: #0d0e14; color: #fff; font-size: 0.9rem; }
.login-error { font-size: 0.78rem; color: #f87171; }
.login-btns { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px; }
.btn-cancel, .btn-submit { padding: 7px 14px; border-radius: 7px; font-size: 0.85rem; font-weight: 600; cursor: pointer; }
.btn-cancel { background: transparent; color: #cbd5e1; border: 1px solid rgba(255, 255, 255, 0.2); }
.btn-submit { background: linear-gradient(135deg, #d4af37, #f5d78e); color: #16130e; border: none; }
.interact-prompt {
  position: fixed; bottom: 76px; left: 50%; transform: translateX(-50%);
  display: flex; align-items: center; gap: 10px; padding: 10px 18px;
  background: rgba(15, 15, 22, 0.88); color: #f8e3a1; border: 1px solid rgba(212, 175, 55, 0.65);
  border-radius: 12px; font-size: 0.95rem; z-index: 35;
}
.interact-prompt.seated { border-color: rgba(74, 222, 128, 0.7); color: #dcfce7; }
.interact-prompt.portal { border-color: rgba(125, 211, 252, 0.75); color: #e0f2fe; }
.key-badge {
  display: inline-flex; align-items: center; justify-content: center; min-width: 26px; height: 26px;
  padding: 0 6px; background: #d4af37; color: #14110f; font-weight: 700; border-radius: 6px;
}
.open-btn { padding: 4px 10px; background: rgba(212, 175, 55, 0.2); color: #f8e3a1; border: 1px solid rgba(212, 175, 55, 0.5); border-radius: 6px; cursor: pointer; }
</style>
