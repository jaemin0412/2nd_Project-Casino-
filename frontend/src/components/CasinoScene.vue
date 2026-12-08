<template>
  <div ref="containerRef" class="casino-container">
    <div v-if="loadingProgress < 100" class="loading-overlay">
      카지노 에셋 로딩 중... {{ loadingProgress }}%
    </div>
    <div v-if="currentZoneBanner" class="zone-banner">
      {{ currentZoneBanner }}
    </div>
    <div class="crosshair"></div>
  </div>

  <!-- 우측 상단 GTA 스타일 보유 칩 · 스탯 HUD -->
  <aside class="player-hud" :style="hudBorderStyle">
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
          @click.stop="handleDailyBonus"
        >
          보너스
        </button>
        <button
          v-if="!isLoggedIn"
          type="button"
          class="hud-action-btn login"
          @click.stop="openLoginModal"
        >
          로그인
        </button>
        <button
          type="button"
          class="hud-refresh-btn"
          :disabled="hudLoading"
          title="칩·스탯 새로고침"
          @click.stop="refreshHud"
        >
          ↻
        </button>
      </div>
    </div>

    <div class="hud-chip-row">
      <span class="chip-dot">●</span>
      <span class="chip-value">{{ formatNumber(hudProfile.chipBalance) }}</span>
      <span class="chip-unit">CHIPS</span>
      <span
        v-if="chipDelta !== 0"
        class="chip-delta"
        :class="chipDelta > 0 ? 'plus' : 'minus'"
      >
        {{ chipDelta > 0 ? '+' : '' }}{{ formatNumber(chipDelta) }}
      </span>
    </div>

    <div v-if="isLoggedIn" class="hud-profit-row">
      <span class="profit-label">누적 순수익</span>
      <span
        class="profit-value"
        :class="{
          plus: hudProfile.totalProfit > 0,
          minus: hudProfile.totalProfit < 0,
        }"
      >
        {{ hudProfile.totalProfit > 0 ? '+' : '' }}{{ formatNumber(hudProfile.totalProfit) }}
      </span>
    </div>

    <div class="hud-stats">
      <div class="stat-box">
        <span class="stat-label">RANK</span>
        <span class="stat-value">
          {{ hudProfile.rank === '-' ? '-' : `#${hudProfile.rank}` }}
        </span>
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

  <!-- 간편 세션 로그인 모달 (POST /api/auth/login) -->
  <div v-if="isLoginModalOpen" class="login-backdrop" @click.self="closeLoginModal">
    <form class="login-modal" @submit.prevent="handleLogin">
      <h3>AUREUM CASINO 로그인</h3>
      <p class="login-desc">Spring 세션 인증으로 칩과 스탯을 연동합니다.</p>
      <input
        v-model.trim="loginForm.email"
        type="email"
        placeholder="이메일"
        required
      />
      <input
        v-model="loginForm.password"
        type="password"
        placeholder="비밀번호"
        required
      />
      <div v-if="loginError" class="login-error">{{ loginError }}</div>
      <div class="login-btns">
        <button type="button" class="btn-cancel" @click="closeLoginModal">닫기</button>
        <button type="submit" class="btn-submit" :disabled="loginSubmitting">
          {{ loginSubmitting ? '로그인 중...' : '로그인' }}
        </button>
      </div>
    </form>
  </div>

  <div v-if="seatedZone && !isOverlayOpen" class="interact-prompt seated">
    <span class="key-badge">E</span>
    <span>{{ seatedZone.name }} 착석 중 · 일어서기 (E / Space)</span>
    <button type="button" class="open-btn" @click.stop="standUpFromSeat">
      일어서기
    </button>
  </div>

  <div v-else-if="nearbyZone && !isOverlayOpen" class="interact-prompt">
    <span class="key-badge">E</span>
    <span>{{ nearbyZone.name }} {{ nearbyZone.type === 'seat' ? '앉기' : '입장' }}</span>
    <button type="button" class="open-btn" @click.stop="handleInteract(nearbyZone)">
      {{ nearbyZone.type === 'seat' ? '앉기' : '열기' }}
    </button>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const emit = defineEmits(['open-game', 'hud-updated']);

const containerRef = ref(null);
const loadingProgress = ref(0);
const nearbyZone = ref(null);
const seatedZone = ref(null);
const isGameModalOpen = ref(false);
const isLoginModalOpen = ref(false);
const currentZoneBanner = ref('MAIN LOBBY');

const isOverlayOpen = computed(() => isGameModalOpen.value || isLoginModalOpen.value);

// =========================================================
// 백엔드 실연동 HUD 상태 & 실시간 동기화
// =========================================================
const DEFAULT_HUD_PROFILE = () => ({
  userId: null,
  nickname: 'Guest',
  role: 'USER',
  chipBalance: 0,
  totalWagered: 0,
  totalProfit: 0,
  vipTierLevel: 0,
  vipTierCode: 'NORMAL',
  vipTierName: 'NORMAL',
  badgeColor: '',
  rank: '-',
  winRate: 0,
  totalGames: 0,
});

const isLoggedIn = ref(false);
const hudProfile = ref(DEFAULT_HUD_PROFILE());
const hudLoading = ref(false);
const hudError = ref('');
const hudNotice = ref('');
const chipDelta = ref(0);

const loginForm = ref({ email: '', password: '' });
const loginSubmitting = ref(false);
const loginError = ref('');

let hasLoadedHudOnce = false;
let deltaTimer = null;
let noticeTimer = null;

const isVipUser = computed(() => {
  if (Number(hudProfile.value.vipTierLevel || 0) >= 2) return true;
  const code = String(hudProfile.value.vipTierCode || '').toUpperCase();
  return code !== '' && code !== 'NORMAL' && code !== 'BRONZE' && code !== 'NONE';
});

const hudBorderStyle = computed(() => {
  const color = hudProfile.value.badgeColor;
  if (!color) return {};
  return { borderLeftColor: color };
});

const vipBadgeStyle = computed(() => {
  const color = hudProfile.value.badgeColor;
  if (!color) return {};
  return {
    borderColor: color,
    color: '#fff6dc',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  };
});

const formatNumber = (val) => Number(val || 0).toLocaleString('ko-KR');

const showChipDelta = (diff) => {
  if (!diff) return;
  chipDelta.value = diff;
  clearTimeout(deltaTimer);
  deltaTimer = setTimeout(() => {
    chipDelta.value = 0;
  }, 2500);
};

const showHudNotice = (msg) => {
  hudNotice.value = msg;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    hudNotice.value = '';
  }, 3000);
};

const apiRequest = async (url, options = {}) => {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (res.status === 401 || res.status === 403) {
    const err = new Error('UNAUTHORIZED');
    err.status = res.status;
    throw err;
  }

  let json = null;
  try {
    json = await res.json();
  } catch (e) {
    throw new Error(`서버 응답 파싱 실패 (HTTP ${res.status})`);
  }

  if (!res.ok || json.success === false) {
    throw new Error(json.message || `API 요청 실패 (HTTP ${res.status})`);
  }

  return json;
};

const extractStatsFromRankApi = (statsData) => {
  if (!statsData) return null;

  const sumRows = (rows) => {
    if (!Array.isArray(rows) || rows.length === 0) return null;
    let totalGames = 0;
    let totalWins = 0;

    for (const row of rows) {
      const wins = Number(row.winCount ?? row.wins ?? 0);
      const losses = Number(row.loseCount ?? row.lossCount ?? row.losses ?? 0);
      const games = Number(
        row.totalGames ??
          row.gamesPlayed ??
          row.playCount ??
          row.roundCount ??
          row.betCount ??
          wins + losses
      );
      totalGames += games;
      totalWins += wins;
    }

    const winRate =
      totalGames > 0 ? Math.round((totalWins / totalGames) * 1000) / 10 : 0;
    return { totalGames, winRate };
  };

  if (Array.isArray(statsData)) {
    return sumRows(statsData);
  }

  const summary = statsData.summary ?? statsData.total ?? statsData;
  const wins = Number(summary.winCount ?? summary.wins ?? 0);
  const losses = Number(summary.loseCount ?? summary.lossCount ?? summary.losses ?? 0);
  const rawGames =
    summary.totalGames ??
    summary.gamesPlayed ??
    summary.playCount ??
    summary.roundCount ??
    summary.betCount;

  if (rawGames !== undefined && rawGames !== null) {
    const totalGames = Number(rawGames);
    const winRate =
      summary.winRate !== undefined && summary.winRate !== null
        ? Math.round(Number(summary.winRate) * 10) / 10
        : totalGames > 0
          ? Math.round((wins / totalGames) * 1000) / 10
          : 0;
    return { totalGames, winRate };
  }

  const nestedList =
    statsData.stats ?? statsData.gameStats ?? statsData.list ?? statsData.items;
  if (Array.isArray(nestedList)) {
    return sumRows(nestedList);
  }

  if (wins + losses > 0) {
    const totalGames = wins + losses;
    return {
      totalGames,
      winRate: Math.round((wins / totalGames) * 1000) / 10,
    };
  }

  return null;
};

const summarizeBets = (bets) => {
  if (!Array.isArray(bets) || bets.length === 0) {
    return { totalGames: 0, winRate: 0 };
  }
  const totalGames = bets.length;
  const wins = bets.filter((bet) => {
    const status = String(bet.status || '').toUpperCase();
    return status === 'WIN' || status === 'WON' || status === 'JACKPOT';
  }).length;
  const winRate = Math.round((wins / totalGames) * 1000) / 10;
  return { totalGames, winRate };
};

const extractMyRank = (liveData, userId) => {
  const list = Array.isArray(liveData)
    ? liveData
    : liveData?.rankings ?? liveData?.list ?? liveData?.items ?? liveData?.content ?? [];

  if (!Array.isArray(list) || list.length === 0) return '-';

  const idx = list.findIndex((row) => Number(row.userId) === Number(userId));
  if (idx === -1) return '-';

  const row = list[idx];
  return row.rank ?? row.ranking ?? row.rankNo ?? row.rankOrder ?? idx + 1;
};

const refreshHud = async () => {
  hudLoading.value = true;
  hudError.value = '';

  try {
    const meRes = await apiRequest('/api/auth/me', { method: 'GET' });
    const me = meRes.data || {};
    const userId = me.userId;

    if (!userId) {
      throw new Error('UNAUTHORIZED');
    }

    isLoggedIn.value = true;

    const [balanceResult, statsResult, liveRankResult, betsResult] =
      await Promise.allSettled([
        apiRequest(`/api/chips/balance/${userId}`, { method: 'GET' }),
        apiRequest(`/api/ranks/stats/${userId}`, { method: 'GET' }),
        apiRequest('/api/ranks/live?limit=100', { method: 'GET' }),
        apiRequest(`/api/games/bets/user/${userId}`, { method: 'GET' }),
      ]);

    const balanceDto =
      balanceResult.status === 'fulfilled' && balanceResult.value?.data
        ? balanceResult.value.data
        : me;

    const merged = { ...me, ...balanceDto };

    const statsData =
      statsResult.status === 'fulfilled' ? statsResult.value?.data : null;
    const liveRankData =
      liveRankResult.status === 'fulfilled' ? liveRankResult.value?.data : null;
    const betsList =
      betsResult.status === 'fulfilled' && Array.isArray(betsResult.value?.data)
        ? betsResult.value.data
        : [];

    const parsedStats = extractStatsFromRankApi(statsData);
    const fallbackBetStats = summarizeBets(betsList);

    const totalGames =
      parsedStats && parsedStats.totalGames > 0
        ? parsedStats.totalGames
        : fallbackBetStats.totalGames;

    const winRate =
      parsedStats && parsedStats.totalGames > 0
        ? parsedStats.winRate
        : fallbackBetStats.winRate;

    const rank = extractMyRank(liveRankData, userId);

    const prevChips = hudProfile.value.chipBalance;
    const nextChips = Number(merged.chipBalance ?? 0);

    hudProfile.value = {
      userId,
      nickname: merged.nickname || merged.email || `User #${userId}`,
      role: merged.role || 'USER',
      chipBalance: nextChips,
      totalWagered: Number(merged.totalWagered ?? 0),
      totalProfit: Number(merged.totalProfit ?? 0),
      vipTierLevel: Number(merged.vipTierLevel ?? 0),
      vipTierCode: merged.vipTierCode || 'NORMAL',
      vipTierName: merged.vipTierName || merged.vipTierCode || 'NORMAL',
      badgeColor: merged.badgeColor || '',
      rank,
      winRate,
      totalGames,
    };

    if (hasLoadedHudOnce && nextChips !== prevChips) {
      showChipDelta(nextChips - prevChips);
    }
    hasLoadedHudOnce = true;

    emit('hud-updated', { ...hudProfile.value });
  } catch (err) {
    if (err.message === 'UNAUTHORIZED') {
      isLoggedIn.value = false;
      hasLoadedHudOnce = false;
      hudProfile.value = DEFAULT_HUD_PROFILE();
      hudError.value = 'ESC로 마우스를 풀고 로그인해 주세요';
    } else {
      hudError.value = '백엔드(8081) 연결 확인 필요';
    }
    console.warn('[HUD API 오류]', err);
  } finally {
    hudLoading.value = false;
  }
};

const onExternalHudSync = (event) => {
  const detail = event?.detail || {};
  const immediateBalance =
    detail.chipBalance ?? detail.balance ?? detail.afterBalance;

  if (
    immediateBalance !== undefined &&
    immediateBalance !== null &&
    hasLoadedHudOnce
  ) {
    const prev = hudProfile.value.chipBalance;
    const next = Number(immediateBalance);
    if (!Number.isNaN(next) && next !== prev) {
      hudProfile.value.chipBalance = next;
      showChipDelta(next - prev);
      emit('hud-updated', { ...hudProfile.value });
    }
  }

  refreshHud();
};

const openLoginModal = () => {
  loginError.value = '';
  isLoginModalOpen.value = true;
  moveState.forward = false;
  moveState.backward = false;
  moveState.left = false;
  moveState.right = false;
  controls?.unlock();
};

const closeLoginModal = () => {
  isLoginModalOpen.value = false;
};

const handleLogin = async () => {
  loginSubmitting.value = true;
  loginError.value = '';
  try {
    await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: loginForm.value.email,
        password: loginForm.value.password,
      }),
    });
    loginForm.value.password = '';
    isLoginModalOpen.value = false;
    await refreshHud();
    showHudNotice('로그인 완료');
  } catch (err) {
    loginError.value =
      err.message === 'UNAUTHORIZED'
        ? '이메일 또는 비밀번호를 확인해 주세요.'
        : err.message;
  } finally {
    loginSubmitting.value = false;
  }
};

const handleDailyBonus = async () => {
  hudLoading.value = true;
  hudError.value = '';
  try {
    const res = await apiRequest('/api/chips/daily-bonus', {
      method: 'POST',
      body: JSON.stringify({ userId: hudProfile.value.userId }),
    });
    showHudNotice(res.message || '일일 보너스 지급 완료');
    await refreshHud();
  } catch (err) {
    hudError.value = err.message || '보너스 수령 실패';
  } finally {
    hudLoading.value = false;
  }
};

// =========================================================
// 확장된 40m x 42m 카지노 홀 & 게임별 전용 구역 배치
// =========================================================
const MODEL_CONFIGS = [
  // [ZONE 1: 우측 BLACKJACK ZONE (x: +12.0)] - 테이블 2대 + 칩 + 의자 + 딜러
  { file: 'blackjack_table.glb', pos: [12.0, 0, 2.0], rotY: -Math.PI / 2, targetHeight: 0.95, snapBottomY: 0 },
  { file: 'casino_chips_free_model.glb', pos: [12.0, 0.95, 2.0], rotY: 1.5, targetHeight: 0.14, snapBottomY: 0.95 },
  { file: '딜러누나.glb', pos: [13.2, 0, 2.0], rotY: -Math.PI / 2, targetHeight: 1.72, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [10.4, 0, 0.8], rotY: Math.PI / 2 - 0.35, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [10.1, 0, 2.0], rotY: Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [10.4, 0, 3.2], rotY: Math.PI / 2 + 0.35, targetHeight: 0.9, snapBottomY: 0 },

  { file: 'blackjack_table.glb', pos: [12.0, 0, -6.5], rotY: -Math.PI / 2, targetHeight: 0.95, snapBottomY: 0 },
  { file: 'casino_chips_free_model.glb', pos: [12.0, 0.95, -6.5], rotY: 2.3, targetHeight: 0.14, snapBottomY: 0.95 },
  { file: '딜러누나앉아있음.glb', pos: [13.2, 0, -6.5], rotY: -Math.PI / 2, targetHeight: 1.35, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [10.4, 0, -7.7], rotY: Math.PI / 2 - 0.35, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [10.1, 0, -6.5], rotY: Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [10.4, 0, -5.3], rotY: Math.PI / 2 + 0.35, targetHeight: 0.9, snapBottomY: 0 },

  // [ZONE 2: 중앙 POKER & BACCARAT 하이롤러 존 (x: 0)]
  // 앞쪽: 포커 테이블 (z: -2.0) + 딜러
  { file: 'poker_table.glb', pos: [0, 0, -2.0], rotY: 0, targetHeight: 0.85, snapBottomY: 0 },
  { file: 'casino_chips_free_model.glb', pos: [0, 0.85, -2.0], rotY: 1.2, targetHeight: 0.14, snapBottomY: 0.85 },
  { file: '딜러누나.glb', pos: [0, 0, -3.55], rotY: 0, targetHeight: 1.72, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [-1.9, 0, -2.0], rotY: Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [1.9, 0, -2.0], rotY: -Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [0, 0, -0.3], rotY: Math.PI, targetHeight: 0.9, snapBottomY: 0 },

  // 안쪽: 바카라 전용 테이블 (z: -10.0) + 칩 + 딜러
  { file: '바카라테이블.glb', pos: [0, 0, -10.0], rotY: Math.PI / 2, targetHeight: 0.92, snapBottomY: 0 },
  { file: 'casino_chips_free_model.glb', pos: [0, 0.92, -10.0], rotY: 0.7, targetHeight: 0.14, snapBottomY: 0.92 },
  { file: '딜러누나.glb', pos: [0, 0, -11.45], rotY: 0, targetHeight: 1.72, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [-1.3, 0, -8.5], rotY: Math.PI - 0.3, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [0, 0, -8.2], rotY: Math.PI, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [1.3, 0, -8.5], rotY: Math.PI + 0.3, targetHeight: 0.9, snapBottomY: 0 },

  // [ZONE 3: 좌측 뒤 ROULETTE ZONE (x: -11.5, z: -5.5)]
  { file: 'roulette_table.glb', pos: [-11.5, 0, -5.5], rotY: Math.PI / 2, targetHeight: 1.05, snapBottomY: 0 },
  { file: 'casino_chips_free_model.glb', pos: [-11.5, 0.88, -5.5], rotY: 0.4, targetHeight: 0.14, snapBottomY: 0.88 },
  { file: 'chair__futuristic_chair.glb', pos: [-9.6, 0, -6.7], rotY: -Math.PI / 2 + 0.3, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [-9.4, 0, -5.5], rotY: -Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [-9.6, 0, -4.3], rotY: -Math.PI / 2 - 0.3, targetHeight: 0.9, snapBottomY: 0 },

  // [ZONE 4: 좌측 앞 SLOT ZONE (x: -17.8, z: +2.0 ~ +11.6)]
  { file: 'slot-machine.glb', pos: [-17.8, 0, 2.0], rotY: Math.PI / 2, targetHeight: 2.1, snapBottomY: 0 },
  { file: 'slot-machine.glb', pos: [-17.8, 0, 5.2], rotY: Math.PI / 2, targetHeight: 2.1, snapBottomY: 0 },
  { file: 'slot-machine.glb', pos: [-17.8, 0, 8.4], rotY: Math.PI / 2, targetHeight: 2.1, snapBottomY: 0 },
  { file: 'slot-machine.glb', pos: [-17.8, 0, 11.6], rotY: Math.PI / 2, targetHeight: 2.1, snapBottomY: 0 },

  { file: 'chair__futuristic_chair.glb', pos: [-16.1, 0, 2.0], rotY: -Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [-16.1, 0, 5.2], rotY: -Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [-16.1, 0, 8.4], rotY: -Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [-16.1, 0, 11.6], rotY: -Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },

  // [ZONE 5: 우측 앞 BILLIARD & REST LOUNGE] + 자판기 + 쓰레기통 + 입구 대기석
  { file: '당구대.glb', pos: [13.5, 0, 10.5], rotY: 0, targetHeight: 0.85, snapBottomY: 0 },
  { file: 'leather_couch.glb', pos: [17.4, 0, 10.5], rotY: -Math.PI / 2, targetHeight: 0.95, snapBottomY: 0 },
  { file: '자판기.glb', pos: [18.4, 0, 6.8], rotY: -Math.PI / 2, targetHeight: 2.05, snapBottomY: 0 },
  { file: '자판기.glb', pos: [18.4, 0, 14.0], rotY: -Math.PI / 2, targetHeight: 2.05, snapBottomY: 0 },
  { file: '쓰레기통.glb', pos: [18.2, 0, 8.3], rotY: -Math.PI / 2, targetHeight: 0.85, snapBottomY: 0 },
  { file: '쓰레기통.glb', pos: [-17.5, 0, 13.8], rotY: Math.PI / 2, targetHeight: 0.85, snapBottomY: 0 },
  { file: 'waiting_chair.glb', pos: [-6.5, 0, 14.5], rotY: Math.PI, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'waiting_chair.glb', pos: [6.5, 0, 14.5], rotY: Math.PI, targetHeight: 0.9, snapBottomY: 0 },

  // 홀 전역 스태프 NPC 배치
  { file: 'waiter.glb', pos: [5.5, 0, 3.8], rotY: -0.6, targetHeight: 1.75, snapBottomY: 0 },
  { file: 'waitress_with_notepad.glb', pos: [-5.5, 0, 3.5], rotY: 0.6, targetHeight: 1.7, snapBottomY: 0 },
  { file: 'waiter.glb', pos: [5.2, 0, -6.8], rotY: -1.1, targetHeight: 1.75, snapBottomY: 0 },
  { file: 'waitress_with_notepad.glb', pos: [-5.8, 0, -8.5], rotY: 0.9, targetHeight: 1.7, snapBottomY: 0 },

  // 천장 대형 샹들리에 2기 (앞홀 & 안쪽 홀)
  { file: 'antique_chandelier.glb', pos: [0, 10.5, 4.0], rotY: 0, targetHeight: 2.4, snapTopY: 10.5 },
  { file: 'antique_chandelier.glb', pos: [0, 10.5, -6.5], rotY: Math.PI / 4, targetHeight: 2.4, snapTopY: 10.5 },

  // [2F VIP LOUNGE (y: 4.5, z: -15 ~ -25)]
  { file: 'chesterfield_lounge_set.glb', pos: [0, 4.5, -19.5], rotY: 0, targetHeight: 1.0, snapBottomY: 4.5 },
  { file: 'basket_swing_chair.glb', pos: [-11.5, 4.5, -18.5], rotY: 0.4, targetHeight: 1.9, snapBottomY: 4.5 },
  { file: 'basket_swing_chair.glb', pos: [11.5, 4.5, -18.5], rotY: -0.4, targetHeight: 1.9, snapBottomY: 4.5 },
  { file: 'leather_couch.glb', pos: [-6.0, 4.5, -23.2], rotY: 0, targetHeight: 0.9, snapBottomY: 4.5 },
  { file: 'leather_couch.glb', pos: [6.0, 4.5, -23.2], rotY: 0, targetHeight: 0.9, snapBottomY: 4.5 },
  { file: 'waiter.glb', pos: [4.8, 4.5, -20.5], rotY: -0.6, targetHeight: 1.75, snapBottomY: 4.5 },
  { file: 'waitress_with_notepad.glb', pos: [-4.8, 4.5, -20.0], rotY: 0.7, targetHeight: 1.7, snapBottomY: 4.5 },
];

// 각 게임 구역의 테이블/머신 상호작용 좌표
const INTERACTABLE_ZONES = [
  // 우측 블랙잭 존 (2테이블)
  { id: 'blackjack', name: '블랙잭 테이블 A', pos: [12.0, 0, 2.0], radius: 3.8 },
  { id: 'blackjack', name: '블랙잭 테이블 B', pos: [12.0, 0, -6.5], radius: 3.8 },

  // 중앙 포커 & 바카라 존
  { id: 'poker', name: '하이롤러 포커 테이블', pos: [0, 0, -2.0], radius: 3.8 },
  { id: 'baccarat', name: '바카라 메인 테이블', pos: [0, 0, -10.0], radius: 3.8 },

  // 좌측 뒤 룰렛 존
  { id: 'roulette', name: '유러피안 룰렛 테이블', pos: [-11.5, 0, -5.5], radius: 3.8 },

  // 좌측 앞 슬롯 존 (4머신)
  { id: 'slot-left-1', name: '슬롯머신 #1', pos: [-17.8, 0, 2.0], radius: 3.2 },
  { id: 'slot-left-2', name: '슬롯머신 #2', pos: [-17.8, 0, 5.2], radius: 3.2 },
  { id: 'slot-right-1', name: '슬롯머신 #3', pos: [-17.8, 0, 8.4], radius: 3.2 },
  { id: 'slot-right-2', name: '슬롯머신 #4', pos: [-17.8, 0, 11.6], radius: 3.2 },
];

// 소파·의자 착석 구역 (1층 라운지/대기석 + 2층 VIP 라운지)
const SEAT_ZONES = [
  // 1F 로비 대기석 & 우측 라운지 소파
  {
    id: 'waiting-left',
    type: 'seat',
    name: '로비 좌측 대기 소파',
    pos: [-6.5, 0, 14.5],
    sitPos: [-6.5, 1.15, 14.4],
    lookAt: [0, 1.5, 4.0],
    radius: 2.6,
  },
  {
    id: 'waiting-right',
    type: 'seat',
    name: '로비 우측 대기 소파',
    pos: [6.5, 0, 14.5],
    sitPos: [6.5, 1.15, 14.4],
    lookAt: [0, 1.5, 4.0],
    radius: 2.6,
  },
  {
    id: 'lounge-1f-couch',
    type: 'seat',
    name: '1층 휴식 가죽 소파',
    pos: [16.5, 0, 10.5],
    sitPos: [16.3, 1.15, 10.5],
    lookAt: [6.0, 1.4, 8.0],
    radius: 2.8,
  },

  // 2F 체스터필드 라운지 세트
  {
    id: 'sofa-vip-center',
    type: 'seat',
    name: 'VIP 체스터필드 소파',
    pos: [0, 4.5, -20.4],
    sitPos: [0, 5.65, -20.35],
    lookAt: [0, 5.6, -10.0],
    radius: 2.8,
  },
  {
    id: 'sofa-vip-left',
    type: 'seat',
    name: 'VIP 왼쪽 암체어',
    pos: [-1.9, 4.5, -19.1],
    sitPos: [-1.85, 5.65, -19.1],
    lookAt: [2.0, 5.6, -19.1],
    radius: 2.3,
  },
  {
    id: 'sofa-vip-right',
    type: 'seat',
    name: 'VIP 오른쪽 암체어',
    pos: [1.9, 4.5, -19.1],
    sitPos: [1.85, 5.65, -19.1],
    lookAt: [-2.0, 5.6, -19.1],
    radius: 2.3,
  },
  // 2F 뒷벽 가죽 소파 2개
  {
    id: 'sofa-leather-left',
    type: 'seat',
    name: 'VIP 가죽 소파',
    pos: [-6.0, 4.5, -23.2],
    sitPos: [-6.0, 5.62, -23.05],
    lookAt: [-6.0, 5.55, -15.0],
    radius: 2.6,
  },
  {
    id: 'sofa-leather-right',
    type: 'seat',
    name: 'VIP 가죽 소파',
    pos: [6.0, 4.5, -23.2],
    sitPos: [6.0, 5.62, -23.05],
    lookAt: [6.0, 5.55, -15.0],
    radius: 2.6,
  },
  // 2F 스윙 체어 2개
  {
    id: 'swing-left',
    type: 'seat',
    name: 'VIP 스윙 체어',
    pos: [-11.5, 4.5, -18.5],
    sitPos: [-11.5, 5.7, -18.5],
    lookAt: [0, 5.6, -18.5],
    radius: 2.4,
  },
  {
    id: 'swing-right',
    type: 'seat',
    name: 'VIP 스윙 체어',
    pos: [11.5, 4.5, -18.5],
    sitPos: [11.5, 5.7, -18.5],
    lookAt: [0, 5.6, -18.5],
    radius: 2.4,
  },
];

// 플레이어 현재 좌표 기준 구역명 판별
const detectCurrentAreaName = (x, y, z) => {
  if (y - EYE_HEIGHT >= 3.8) return '2F · VIP LOUNGE';
  if (x <= -13.5 && z >= -0.5) return 'SLOT ZONE · 슬롯 아케이드';
  if (x <= -6.0 && z < -0.5) return 'ROULETTE ZONE · 룰렛 구역';
  if (x >= 6.5 && z <= 6.5) return 'BLACKJACK ZONE · 블랙잭 구역';
  if (x >= 11.5 && z > 6.5) return 'LOUNGE · 휴식 라운지';
  if (Math.abs(x) < 6.5 && z <= 2.0 && z >= -14.5) return 'HIGH ROLLER · 포커 & 바카라';
  return 'MAIN LOBBY · 메인 로비';
};

let scene, camera, renderer, controls, animationId;
const walkableMeshes = [];

const EYE_HEIGHT = 1.7;
const GRAVITY = 38.0;
const JUMP_FORCE = 9.5;
const MOVE_SPEED = 8.0; // 넓어진 홀에 맞춰 이동 속도 상향

let velocityY = 0;
let isGrounded = true;
const moveState = { forward: false, backward: false, left: false, right: false };
const raycaster = new THREE.Raycaster();
const downDir = new THREE.Vector3(0, -1, 0);
const clock = new THREE.Clock();
const savedStandPos = new THREE.Vector3();
const seatTargetPos = new THREE.Vector3();

const resumeWalk = () => {
  isGameModalOpen.value = false;
  moveState.forward = false;
  moveState.backward = false;
  moveState.left = false;
  moveState.right = false;
  refreshHud();
  try {
    controls?.lock();
  } catch (e) {
    // 브라우저 포인터 락 제한 시 캔버스 클릭으로 재고정 가능
  }
};

const pauseWalk = () => {
  isGameModalOpen.value = true;
  moveState.forward = false;
  moveState.backward = false;
  moveState.left = false;
  moveState.right = false;
  controls?.unlock();
};

defineExpose({ resumeWalk, pauseWalk, refreshHud });

const sitOnSeat = (zone) => {
  if (!zone || !camera) return;
  savedStandPos.copy(camera.position);
  seatTargetPos.set(...zone.sitPos);
  seatedZone.value = zone;
  moveState.forward = false;
  moveState.backward = false;
  moveState.left = false;
  moveState.right = false;
  velocityY = 0;
  camera.position.copy(seatTargetPos);
  camera.lookAt(...zone.lookAt);
};

const standUpFromSeat = () => {
  if (!seatedZone.value || !camera) return;
  camera.position.copy(savedStandPos);
  velocityY = 0;
  isGrounded = true;
  seatedZone.value = null;
};

const triggerOpenGame = (zone) => {
  if (!zone) return;
  isGameModalOpen.value = true;
  moveState.forward = false;
  moveState.backward = false;
  moveState.left = false;
  moveState.right = false;
  controls?.unlock();
  emit('open-game', zone.id);
};

const handleInteract = (zone) => {
  if (!zone) return;
  if (zone.type === 'seat') {
    sitOnSeat(zone);
  } else {
    triggerOpenGame(zone);
  }
};

const onKeyDown = (e) => {
  if (isOverlayOpen.value) return;

  if (seatedZone.value) {
    if ((e.code === 'KeyE' || e.code === 'Space') && !e.repeat) {
      e.preventDefault();
      standUpFromSeat();
    }
    return;
  }

  if (e.code === 'KeyW') moveState.forward = true;
  if (e.code === 'KeyS') moveState.backward = true;
  if (e.code === 'KeyA') moveState.left = true;
  if (e.code === 'KeyD') moveState.right = true;
  if (e.code === 'Space' && !e.repeat && isGrounded && controls?.isLocked) {
    velocityY = JUMP_FORCE;
    isGrounded = false;
  }
  if (e.code === 'KeyE' && !e.repeat && nearbyZone.value) {
    handleInteract(nearbyZone.value);
  }
};

const onKeyUp = (e) => {
  if (e.code === 'KeyW') moveState.forward = false;
  if (e.code === 'KeyS') moveState.backward = false;
  if (e.code === 'KeyA') moveState.left = false;
  if (e.code === 'KeyD') moveState.right = false;
};

// 3D 구역 안내 간판(네온 사인) 생성 헬퍼
const createZoneSign = (title, subtitle, accentColor = '#f5d78e') => {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(10, 12, 18, 0.92)';
  ctx.fillRect(8, 8, 496, 124);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, 492, 120);

  ctx.fillStyle = accentColor;
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 54);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 22px sans-serif';
  ctx.fillText(subtitle, 256, 100);

  const texture = new THREE.CanvasTexture(canvas);
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.15), mat);
};

// 바닥 카펫 존 + 골드 테두리 몰딩 생성 헬퍼
const addFloorZoneCarpet = (scene, { x, z, w, d, color, borderColor = 0xd4af37 }) => {
  const carpet = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.02, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.78 })
  );
  carpet.position.set(x, 0.01, z);
  carpet.receiveShadow = true;
  scene.add(carpet);

  const borderMat = new THREE.MeshStandardMaterial({
    color: borderColor,
    metalness: 0.75,
    roughness: 0.25,
  });
  const t = 0.1;
  const h = 0.03;

  const topB = new THREE.Mesh(new THREE.BoxGeometry(w + t, h, t), borderMat);
  topB.position.set(x, 0.015, z - d / 2);
  const botB = new THREE.Mesh(new THREE.BoxGeometry(w + t, h, t), borderMat);
  botB.position.set(x, 0.015, z + d / 2);
  const leftB = new THREE.Mesh(new THREE.BoxGeometry(t, h, d + t), borderMat);
  leftB.position.set(x - w / 2, 0.015, z);
  const rightB = new THREE.Mesh(new THREE.BoxGeometry(t, h, d + t), borderMat);
  rightB.position.set(x + w / 2, 0.015, z);

  scene.add(topB, botB, leftB, rightB);
};

// 낮은 벨벳 파티션 펜스 생성 헬퍼 (통로는 열고 구역 경계만 시각적으로 분리)
const addZoneDivider = (scene, x1, z1, x2, z2) => {
  const postMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.2 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x8b1e24, roughness: 0.6 });

  [
    [x1, z1],
    [x2, z2],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.9, 12), postMat);
    post.position.set(px, 0.45, pz);
    post.castShadow = true;
    scene.add(post);
  });

  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 8), ropeMat);
  rope.position.set((x1 + x2) / 2, 0.76, (z1 + z2) / 2);
  rope.rotation.z = Math.PI / 2;
  rope.rotation.y = -Math.atan2(dz, dx);
  scene.add(rope);
};

const buildArchitecture = (scene) => {
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x2a090d, roughness: 0.85 });
  const vipFloorMat = new THREE.MeshStandardMaterial({ color: 0x1e1f29, roughness: 0.45 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x171316, roughness: 0.9 });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x100d10, roughness: 0.9 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.75, roughness: 0.25 });

  // 1층 대홀 바닥 (40m x 42m, x: -20 ~ +20, z: -25 ~ +17)
  const floor1F = new THREE.Mesh(new THREE.BoxGeometry(40, 0.2, 42), floorMat);
  floor1F.position.set(0, -0.1, -4.0);
  floor1F.receiveShadow = true;
  scene.add(floor1F);
  walkableMeshes.push(floor1F);

  // 천장 (40m x 42m, 높이 y = 10.5)
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(40, 0.2, 42), ceilingMat);
  ceiling.position.set(0, 10.6, -4.0);
  scene.add(ceiling);

  // 4면 외벽
  const walls = [
    { size: [40, 10.5, 0.4], pos: [0, 5.25, -25.2] },
    { size: [40, 10.5, 0.4], pos: [0, 5.25, 17.2] },
    { size: [0.4, 10.5, 42], pos: [-20.2, 5.25, -4.0] },
    { size: [0.4, 10.5, 42], pos: [20.2, 5.25, -4.0] },
  ];
  walls.forEach(({ size, pos }) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(...size), wallMat);
    wall.position.set(...pos);
    wall.receiveShadow = true;
    scene.add(wall);
  });

  // 벽면 상·하단 골드 몰딩
  [
    { size: [40, 0.16, 0.1], pos: [0, 4.5, -24.95] },
    { size: [40, 0.16, 0.1], pos: [0, 4.5, 16.95] },
    { size: [0.1, 0.16, 42], pos: [-19.95, 4.5, -4.0] },
    { size: [0.1, 0.16, 42], pos: [19.95, 4.5, -4.0] },
  ].forEach(({ size, pos }) => {
    const molding = new THREE.Mesh(new THREE.BoxGeometry(...size), goldMat);
    molding.position.set(...pos);
    scene.add(molding);
  });

  // =========================================================
  // 게임별 바닥 구역 카펫 + 파티션 + 3D 네온 간판
  // =========================================================
  // 1) 로비 메인 레드 카펫 통로
  addFloorZoneCarpet(scene, { x: 0, z: 10.2, w: 5.2, d: 12.0, color: 0x5c1118 });

  // 2) 중앙 하이롤러 존 (포커 + 바카라)
  addFloorZoneCarpet(scene, { x: 0, z: -6.0, w: 9.2, d: 15.0, color: 0x451219 });
  addZoneDivider(scene, -4.8, 1.5, -2.6, 1.5);
  addZoneDivider(scene, 2.6, 1.5, 4.8, 1.5);
  const centerSign = createZoneSign('POKER · BACCARAT', 'HIGH ROLLER TABLE ZONE', '#f5d78e');
  centerSign.position.set(0, 3.6, -13.6);
  scene.add(centerSign);

  // 3) 우측 블랙잭 존 (로얄 블루 카펫)
  addFloorZoneCarpet(scene, { x: 11.8, z: -2.2, w: 7.4, d: 15.0, color: 0x10253f, borderColor: 0x60a5fa });
  addZoneDivider(scene, 7.9, 5.2, 7.9, 0.8);
  addZoneDivider(scene, 7.9, -4.0, 7.9, -9.2);
  const bjSign = createZoneSign('BLACKJACK ZONE', '21 CLASSIC · VIP TABLES', '#7dd3fc');
  bjSign.position.set(11.8, 3.6, -10.2);
  bjSign.rotation.y = -0.25;
  scene.add(bjSign);

  // 4) 좌측 뒤 룰렛 존 (에메랄드 그린 카펫)
  addFloorZoneCarpet(scene, { x: -11.2, z: -5.5, w: 7.4, d: 8.6, color: 0x0f3326, borderColor: 0x34d399 });
  addZoneDivider(scene, -7.3, -1.2, -7.3, -9.6);
  const rouletteSign = createZoneSign('ROULETTE ZONE', 'EUROPEAN SINGLE ZERO', '#6ee7b7');
  rouletteSign.position.set(-11.2, 3.6, -10.2);
  rouletteSign.rotation.y = 0.25;
  scene.add(rouletteSign);

  // 5) 좌측 앞 슬롯 존 (퍼플 네온 카펫)
  addFloorZoneCarpet(scene, { x: -16.8, z: 6.8, w: 5.2, d: 13.4, color: 0x28143d, borderColor: 0xc084fc });
  addZoneDivider(scene, -14.0, 0.4, -14.0, 4.4);
  addZoneDivider(scene, -14.0, 9.2, -14.0, 13.2);
  const slotSign = createZoneSign('SLOT ARCADE', 'MEGA JACKPOT MACHINES', '#d8b4fe');
  slotSign.position.set(-19.5, 3.5, 6.8);
  slotSign.rotation.y = Math.PI / 2;
  scene.add(slotSign);

  // 6) 우측 앞 휴식 라운지 존
  addFloorZoneCarpet(scene, { x: 16.0, z: 10.5, w: 5.2, d: 6.4, color: 0x2c221b, borderColor: 0xfbbf24 });

  // =========================================================
  // 2층 VIP 발코니 (z: -15 ~ -25) + 양쪽 계단 (x: ±15.5)
  // =========================================================
  const floor2F = new THREE.Mesh(new THREE.BoxGeometry(40, 0.3, 10), vipFloorMat);
  floor2F.position.set(0, 4.35, -20.0);
  floor2F.receiveShadow = true;
  scene.add(floor2F);
  walkableMeshes.push(floor2F);

  const vipSign = createZoneSign('VIP LOUNGE · 2F', 'PRIVATE SOFA & CONCIERGE', '#fde047');
  vipSign.position.set(0, 6.4, -15.0);
  scene.add(vipSign);

  // 2층 난간 (계단 출입구 x: ±15.5 부근 개방)
  const railings = [
    { w: 28.0, x: 0 },
    { w: 3.0, x: -18.5 },
    { w: 3.0, x: 18.5 },
  ];
  railings.forEach(({ w, x }) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 1.0, 0.12), goldMat);
    rail.position.set(x, 5.0, -15.06);
    scene.add(rail);
  });

  // 1F -> 2F 양쪽 계단 + 보행용 투명 경사로
  const stepCount = 15;
  const rampMat = new THREE.MeshBasicMaterial({ visible: false });
  const rampLength = Math.hypot(6.0, 4.5);
  const rampAngle = Math.atan2(4.5, 6.0);

  [-15.5, 15.5].forEach((xPos) => {
    for (let i = 0; i < stepCount; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 0.42), vipFloorMat);
      step.position.set(xPos, (i + 1) * (4.5 / stepCount) - 0.15, -9.0 - (i + 0.5) * (6.0 / stepCount));
      step.receiveShadow = true;
      scene.add(step);
    }

    const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, rampLength), rampMat);
    ramp.position.set(xPos, 2.25, -12.0);
    ramp.rotation.x = rampAngle;
    scene.add(ramp);
    walkableMeshes.push(ramp);
  });
};

const loadAllModels = async (scene) => {
  const loader = new GLTFLoader();
  const uniqueFiles = [...new Set(MODEL_CONFIGS.map((c) => c.file))];
  const loadedCache = {};
  let loadedCount = 0;

  await Promise.all(
    uniqueFiles.map(
      (file) =>
        new Promise((resolve) => {
          loader.load(
            `/models/${file}`,
            (gltf) => {
              loadedCache[file] = gltf.scene;
              loadedCount++;
              loadingProgress.value = Math.round((loadedCount / uniqueFiles.length) * 100);
              resolve();
            },
            undefined,
            (err) => {
              console.warn(`모델 로드 실패: ${file}`, err);
              loadedCount++;
              loadingProgress.value = Math.round((loadedCount / uniqueFiles.length) * 100);
              resolve();
            }
          );
        })
    )
  );

  MODEL_CONFIGS.forEach(({ file, pos, rotY, targetHeight, scale, snapBottomY, snapTopY }) => {
    const baseModel = loadedCache[file];
    if (!baseModel) return;

    const instance = baseModel.clone();
    instance.rotation.y = rotY;

    if (targetHeight) {
      instance.updateMatrixWorld(true);
      const rawBox = new THREE.Box3().setFromObject(instance);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      if (rawSize.y > 0) {
        instance.scale.setScalar(targetHeight / rawSize.y);
      }
    } else if (scale) {
      instance.scale.setScalar(scale);
    }

    instance.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(instance);
    const center = box.getCenter(new THREE.Vector3());

    instance.position.x += pos[0] - center.x;
    instance.position.z += pos[2] - center.z;

    if (snapBottomY !== undefined) {
      instance.position.y += snapBottomY - box.min.y;
    } else if (snapTopY !== undefined) {
      instance.position.y += snapTopY - box.max.y;
    } else {
      instance.position.y += pos[1] - center.y;
    }

    instance.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    scene.add(instance);
  });
};

const handleResize = () => {
  if (!containerRef.value || !camera || !renderer) return;
  const width = containerRef.value.clientWidth;
  const height = containerRef.value.clientHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
};

onMounted(() => {
  refreshHud();
  window.addEventListener('casino:hud-sync', onExternalHudSync);

  const width = containerRef.value.clientWidth;
  const height = containerRef.value.clientHeight;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0b10);

  camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 160);
  camera.position.set(0, EYE_HEIGHT, 14.5);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  containerRef.value.appendChild(renderer.domElement);

  controls = new PointerLockControls(camera, renderer.domElement);
  renderer.domElement.addEventListener('click', () => {
    if (!isOverlayOpen.value) controls.lock();
  });

  // 홀 전체 기본 조명 + 구역별 분위기 조명
  const hemiLight = new THREE.HemisphereLight(0xffeeb1, 0x221515, 1.05);
  scene.add(hemiLight);

  const frontChandelierLight = new THREE.PointLight(0xffddaa, 110, 42);
  frontChandelierLight.position.set(0, 7.6, 4.0);
  frontChandelierLight.castShadow = true;
  scene.add(frontChandelierLight);

  const backChandelierLight = new THREE.PointLight(0xffddaa, 110, 42);
  backChandelierLight.position.set(0, 7.6, -6.5);
  scene.add(backChandelierLight);

  const slotZoneLight = new THREE.PointLight(0xc084fc, 55, 22);
  slotZoneLight.position.set(-16.5, 4.2, 6.8);
  scene.add(slotZoneLight);

  const rouletteZoneLight = new THREE.PointLight(0x34d399, 50, 20);
  rouletteZoneLight.position.set(-11.2, 4.2, -5.5);
  scene.add(rouletteZoneLight);

  const bjZoneLight = new THREE.PointLight(0x60a5fa, 55, 24);
  bjZoneLight.position.set(11.8, 4.2, -2.2);
  scene.add(bjZoneLight);

  const vipLight = new THREE.PointLight(0xffcc88, 75, 28);
  vipLight.position.set(0, 8.5, -20.0);
  scene.add(vipLight);

  buildArchitecture(scene);
  loadAllModels(scene);

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('resize', handleResize);

  const animate = () => {
    animationId = requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);

    if (seatedZone.value) {
      camera.position.lerp(seatTargetPos, Math.min(1, delta * 10));
    } else if (controls.isLocked && !isOverlayOpen.value) {
      const moveZ = Number(moveState.forward) - Number(moveState.backward);
      const moveX = Number(moveState.right) - Number(moveState.left);
      controls.moveForward(moveZ * MOVE_SPEED * delta);
      controls.moveRight(moveX * MOVE_SPEED * delta);

      // 1. 확장된 외곽 벽(40m x 42m) 충돌 제한
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -19.2, 19.2);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -24.2, 16.2);

      // 2. 2층 난간 뚫림 방지 (양쪽 계단 출입구 x: ±15.5 제외)
      const currentFeetY = camera.position.y - EYE_HEIGHT;
      if (currentFeetY >= 3.8) {
        const atLeftStair = camera.position.x >= -16.8 && camera.position.x <= -14.2;
        const atRightStair = camera.position.x >= 14.2 && camera.position.x <= 16.8;
        if (!atLeftStair && !atRightStair && camera.position.z > -15.5) {
          camera.position.z = -15.5;
        }
      }

      // 3. 바닥 높이 감지 (1층, 계단 경사로, 2층)
      raycaster.set(camera.position, downDir);
      const hits = raycaster.intersectObjects(walkableMeshes, false);
      const groundY = hits.length > 0 ? hits[0].point.y : 0;

      // 4. 중력 및 즉시 착지 처리
      velocityY -= GRAVITY * delta;
      camera.position.y += velocityY * delta;

      const feetY = camera.position.y - EYE_HEIGHT;
      if (velocityY <= 0 && feetY <= groundY + 0.05) {
        camera.position.y = groundY + EYE_HEIGHT;
        velocityY = 0;
        isGrounded = true;
      } else if (isGrounded && velocityY <= 0 && feetY - groundY > 0 && feetY - groundY <= 0.45) {
        camera.position.y = groundY + EYE_HEIGHT;
        velocityY = 0;
      } else if (feetY > groundY + 0.05) {
        isGrounded = false;
      }
    }

    // 현재 위치 구역 배너 업데이트
    currentZoneBanner.value = detectCurrentAreaName(
      camera.position.x,
      camera.position.y,
      camera.position.z
    );

    // 5. 가장 가까운 게임 테이블 또는 소파 감지
    let closest = null;
    let minDist = Infinity;

    if (!seatedZone.value) {
      const allZones = [...INTERACTABLE_ZONES, ...SEAT_ZONES];
      for (const zone of allZones) {
        const dx = camera.position.x - zone.pos[0];
        const dy = camera.position.y - EYE_HEIGHT - zone.pos[1];
        const dz = camera.position.z - zone.pos[2];
        if (Math.abs(dy) > 1.8) continue;
        const dist = Math.hypot(dx, dy, dz);

        if (dist <= zone.radius && dist < minDist) {
          minDist = dist;
          closest = zone;
        }
      }
    }
    nearbyZone.value = closest;

    renderer.render(scene, camera);
  };
  animate();
});

onUnmounted(() => {
  cancelAnimationFrame(animationId);
  clearTimeout(deltaTimer);
  clearTimeout(noticeTimer);
  window.removeEventListener('casino:hud-sync', onExternalHudSync);
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('resize', handleResize);
  controls?.dispose();
  renderer?.dispose();
});
</script>

<style scoped>
.casino-container {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background-color: #0b0b10;
}

.loading-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(13, 13, 18, 0.9);
  color: #f5d78e;
  font-size: 1.2rem;
  font-weight: bold;
  z-index: 20;
}

/* 상단 중앙 현재 구역(Zone) 위치 배너 */
.zone-banner {
  position: fixed;
  top: 74px;
  left: 50%;
  transform: translateX(-50%);
  padding: 6px 18px;
  background: rgba(12, 14, 20, 0.78);
  color: #f8e3a1;
  border: 1px solid rgba(212, 175, 55, 0.5);
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 1px;
  backdrop-filter: blur(4px);
  pointer-events: none;
  z-index: 25;
}

.crosshair {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 6px;
  height: 6px;
  background: rgba(255, 255, 255, 0.7);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
  z-index: 10;
}

/* 우측 상단 GTA 스타일 보유 칩 · 스탯 HUD */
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

.hud-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.vip-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.68rem;
  font-weight: 800;
  padding: 2px 8px;
  border-radius: 4px;
  border: 1px solid transparent;
  background: rgba(255, 255, 255, 0.14);
  color: #cfd5df;
  letter-spacing: 0.4px;
}

.vip-badge.isVip {
  background: linear-gradient(135deg, #d4af37, #f8e38c);
  color: #16130e;
}

.vip-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.hud-actions {
  display: flex;
  align-items: center;
  gap: 5px;
  pointer-events: auto;
}

.hud-action-btn,
.hud-refresh-btn {
  height: 24px;
  padding: 0 7px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(212, 175, 55, 0.18);
  color: #f5d78e;
  border: 1px solid rgba(212, 175, 55, 0.5);
  border-radius: 5px;
  cursor: pointer;
  font-size: 0.72rem;
  font-weight: 600;
}

.hud-refresh-btn {
  width: 24px;
  padding: 0;
  font-size: 0.85rem;
}

.hud-action-btn:hover:not(:disabled),
.hud-refresh-btn:hover:not(:disabled) {
  filter: brightness(1.18);
}

.hud-action-btn:disabled,
.hud-refresh-btn:disabled {
  opacity: 0.5;
  cursor: default;
}

.hud-chip-row {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-bottom: 4px;
}

.chip-dot {
  color: #f5c542;
  font-size: 0.85rem;
}

.chip-value {
  font-size: 1.45rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: #ffe082;
}

.chip-unit {
  font-size: 0.7rem;
  font-weight: 600;
  color: #9aa3b2;
}

.chip-delta {
  margin-left: auto;
  font-size: 0.82rem;
  font-weight: 700;
}

.chip-delta.plus {
  color: #4ade80;
}

.chip-delta.minus {
  color: #f87171;
}

.hud-profit-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 0.72rem;
}

.profit-label {
  color: #8b95a5;
}

.profit-value {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #cbd5e1;
}

.profit-value.plus {
  color: #4ade80;
}

.profit-value.minus {
  color: #f87171;
}

.hud-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
}

.stat-box {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stat-label {
  font-size: 0.64rem;
  color: #8b95a5;
  letter-spacing: 0.5px;
}

.stat-value {
  font-size: 0.85rem;
  font-weight: 700;
  color: #f3f4f6;
}

.hud-status {
  margin-top: 8px;
  font-size: 0.72rem;
  color: #9aa3b2;
}

.hud-status.success {
  color: #4ade80;
}

.hud-status.error {
  color: #f87171;
}

.login-backdrop {
  position: fixed;
  inset: 0;
  z-index: 70;
  background: rgba(0, 0, 0, 0.68);
  display: flex;
  align-items: center;
  justify-content: center;
}

.login-modal {
  width: 320px;
  padding: 22px;
  background: #14161f;
  border: 1px solid rgba(212, 175, 55, 0.55);
  border-radius: 12px;
  color: #f5f5f7;
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.6);
}

.login-modal h3 {
  margin: 0;
  font-size: 1.05rem;
  color: #f8e3a1;
}

.login-desc {
  margin: 0 0 4px;
  font-size: 0.78rem;
  color: #9aa3b2;
}

.login-modal input {
  padding: 9px 11px;
  border-radius: 7px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: #0d0e14;
  color: #fff;
  font-size: 0.9rem;
}

.login-error {
  font-size: 0.78rem;
  color: #f87171;
}

.login-btns {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 6px;
}

.btn-cancel,
.btn-submit {
  padding: 7px 14px;
  border-radius: 7px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-cancel {
  background: transparent;
  color: #cbd5e1;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.btn-submit {
  background: linear-gradient(135deg, #d4af37, #f5d78e);
  color: #16130e;
  border: none;
}

.interact-prompt {
  position: fixed;
  bottom: 76px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 18px;
  background: rgba(15, 15, 22, 0.88);
  color: #f8e3a1;
  border: 1px solid rgba(212, 175, 55, 0.65);
  border-radius: 12px;
  font-size: 0.95rem;
  z-index: 35;
}

.interact-prompt.seated {
  border-color: rgba(74, 222, 128, 0.7);
  color: #dcfce7;
}

.key-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  height: 26px;
  padding: 0 6px;
  background: #d4af37;
  color: #14110f;
  font-weight: 700;
  border-radius: 6px;
}

.open-btn {
  padding: 4px 10px;
  background: rgba(212, 175, 55, 0.2);
  color: #f8e3a1;
  border: 1px solid rgba(212, 175, 55, 0.5);
  border-radius: 6px;
  cursor: pointer;
}
</style>