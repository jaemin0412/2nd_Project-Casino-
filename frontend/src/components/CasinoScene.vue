<template>
  <div ref="containerRef" class="casino-container">
    <div v-if="loadingProgress < 100" class="loading-overlay">
      {{ loadingLabel }} ({{ loadingProgress }}%)
    </div>
    <div
      class="stair-fade-overlay"
      :style="{ opacity: stairFadeOpacity }">
    </div>
    <div class="transition-overlay" :class="{ active: isTransitioning }">
      <span>{{ transitionLabel }}</span>
    </div>
    <div v-if="currentZoneBanner" class="zone-banner">
      {{ currentZoneBanner }}
    </div>
    <div v-if="!isThirdPersonView" class="crosshair"></div>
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

  <!-- 간편 세션 로그인 모달 (POST /casino/api/auth/login) -->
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
    <span>{{ seatedZone.name }} 착석 중 · 일어서기 (E / Space) · 3인칭 (V 홀드)</span>
    <button type="button" class="open-btn" @click.stop="standUpFromSeat">
      일어서기
    </button>
  </div>

  <div v-else-if="nearbyZone && !isOverlayOpen" class="interact-prompt" :class="{ portal: nearbyZone.type === 'portal' }">
    <span class="key-badge">E</span>
    <span>
      {{ nearbyZone.name }}
      {{
        nearbyZone.type === 'seat'
          ? '앉기'
          : nearbyZone.type === 'portal'
            ? '이동'
            : nearbyZone.type === 'vending' || nearbyZone.type === 'billiards'
              ? ''
              : '입장'
      }}
    </span>
    <button type="button" class="open-btn" @click.stop="handleInteract(nearbyZone)">
      {{
        nearbyZone.type === 'seat'
          ? '앉기'
          : nearbyZone.type === 'portal'
            ? '이동'
            : nearbyZone.type === 'vending' || nearbyZone.type === 'billiards'
              ? '사용'
              : '열기'
      }}
    </button>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import {collectRoomNpcs,updateRoomNpcs} from '../three/common/npcMotion.js';
import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { ROOMS, DEFAULT_ROOM_ID } from '../three/rooms';
import { buildRoomShell, disposeRoomGroup } from '../three/common/roomHelpers';
import { loadRoomModels, clearRoomModelCache } from '../three/common/modelLoader';
import { updateVipRankingBoard } from '../three/rooms/vipLounge/rankingScreen.js';

const props = defineProps({ restoreView: Object });
const emit = defineEmits(['open-game', 'hud-updated']);
let sceneDisposed = false;
let clearCacheOnExit = false;

const stairFadeOpacity = ref(0);
const containerRef = ref(null);
const loadingProgress = ref(0);
const loadingLabel = ref('카지노 에셋 로딩 중...');
const isTransitioning = ref(false);
const transitionLabel = ref('');
const nearbyZone = ref(null);
const seatedZone = ref(null);
const isGameModalOpen = ref(false);
const isLoginModalOpen = ref(false);
const currentZoneBanner = ref('MAIN LOBBY');
const isThirdPersonView = ref(false);

const isOverlayOpen = computed(
  () => isGameModalOpen.value || isLoginModalOpen.value || isTransitioning.value
);

// 예시: VIP 라운지 입장 시 또는 주기적으로 백엔드 API 호출
const refreshVipRanking = async () => {
  const res = await fetch('/api/vip/rankings'); // 실제 랭킹 API 엔드포인트로 변경
  const data = await res.json();
  updateVipRankingBoard(data);
};

// =========================================================
// 백엔드 실연동 HUD 상태 & 실시간 동기화
// =========================================================
const API_BASE = '/casino';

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
  const fullUrl = url.startsWith(API_BASE) ? url : `${API_BASE}${url}`;
  const res = await fetch(fullUrl, {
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

  if (Array.isArray(statsData)) return sumRows(statsData);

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
  if (Array.isArray(nestedList)) return sumRows(nestedList);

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

    if (!userId) throw new Error('UNAUTHORIZED');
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
      hudError.value = '백엔드 서버 연결 확인 필요';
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
  exitThirdPerson();
  isLoginModalOpen.value = true;
  resetMoveState();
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
// Three.js 포탈 기반 멀티룸 엔진
// =========================================================
let scene, camera, renderer, controls, animationId;
let currentRoom = null;
let currentRoomGroup = null;
let currentRoomRuntime = null;
let roomLoadSeq = 0;

let playerAvatar = null;
let isThirdPerson = false;

const walkableMeshes = [];
const roomNpcs = [];

const EYE_HEIGHT = 1.7;
const GRAVITY = 38.0;
const JUMP_FORCE = 9.5;
const MOVE_SPEED = 7.2;
const THIRD_PERSON_DIST = 3.0;

let velocityY = 0;
let isGrounded = true;
const moveState = { forward: false, backward: false, left: false, right: false };
const raycaster = new THREE.Raycaster();
const downDir = new THREE.Vector3(0, -1, 0);
const camDir = new THREE.Vector3();
const clock = new THREE.Clock();
const savedStandPos = new THREE.Vector3();
const seatTargetPos = new THREE.Vector3();
const savedFirstPersonPos = new THREE.Vector3();

const resetMoveState = () => {
  moveState.forward = false;
  moveState.backward = false;
  moveState.left = false;
  moveState.right = false;
};

const createPlayerAvatar = () => {
  const group = new THREE.Group();
  const suitMat = new THREE.MeshStandardMaterial({ color: 0x1a1c26, roughness: 0.6 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.5 });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.4 });

  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  // 다리 관절 (엉덩이 기준 회전)
  const legGeo = new THREE.CylinderGeometry(0.11, 0.09, 0.85, 12);
  legGeo.translate(0, -0.425, 0);

  const leftLeg = new THREE.Mesh(legGeo, suitMat);
  leftLeg.position.set(-0.14, 0.85, 0);
  const rightLeg = new THREE.Mesh(legGeo, suitMat);
  rightLeg.position.set(0.14, 0.85, 0);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.24), suitMat);
  torso.position.set(0, 1.15, 0);
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 0.25), shirtMat);
  shirt.position.set(0, 1.2, 0.01);
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.26), tieMat);
  tie.position.set(0, 1.18, 0.02);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), skinMat);
  head.position.set(0, 1.64, 0);

  bodyRoot.add(leftLeg, rightLeg, torso, shirt, tie, head);
  group.userData = { bodyRoot, leftLeg, rightLeg };
  group.visible = false;
  return group;
};

const setAvatarPose = (isSeated) => {
  if (!playerAvatar?.userData) return;
  const { bodyRoot, leftLeg, rightLeg } = playerAvatar.userData;
  if (isSeated) {
    leftLeg.rotation.x = -Math.PI / 2;
    rightLeg.rotation.x = -Math.PI / 2;
    bodyRoot.position.y = -0.35;
  } else {
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;
    bodyRoot.position.y = 0;
  }
};

const enterThirdPerson = () => {
  if (isThirdPerson || !camera) return;
  isThirdPerson = true;
  isThirdPersonView.value = true;
  savedFirstPersonPos.copy(seatedZone.value ? seatTargetPos : camera.position);

  if (playerAvatar) {
    if (seatedZone.value) {
      setAvatarPose(true);
      playerAvatar.position.set(seatTargetPos.x, 0, seatTargetPos.z);
      const dx = seatedZone.value.lookAt[0] - seatTargetPos.x;
      const dz = seatedZone.value.lookAt[2] - seatTargetPos.z;
      playerAvatar.rotation.y = Math.atan2(dx, dz);
    } else {
      setAvatarPose(false);
      const feetY = Math.max(0, savedFirstPersonPos.y - EYE_HEIGHT);
      playerAvatar.position.set(savedFirstPersonPos.x, feetY, savedFirstPersonPos.z);
      camera.getWorldDirection(camDir);
      playerAvatar.rotation.y = Math.atan2(camDir.x, camDir.z);
    }
    playerAvatar.visible = true;
  }
};

const exitThirdPerson = () => {
  if (!isThirdPerson) return;
  isThirdPerson = false;
  isThirdPersonView.value = false;
  if (camera) camera.position.copy(savedFirstPersonPos);
  if (playerAvatar) playerAvatar.visible = false;
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const loadRoom = async (roomId, { fromRoomId = null, useFade = true } = {}) => {
  const nextRoom = ROOMS[roomId] || ROOMS[DEFAULT_ROOM_ID];
  if (!nextRoom || !scene || !camera) return;

  const mySeq = ++roomLoadSeq;
  exitThirdPerson();
  resetMoveState();
  seatedZone.value = null;
  nearbyZone.value = null;
  stairFadeOpacity.value = 0;

  if (useFade) {
    transitionLabel.value = nextRoom.bannerName;
    isTransitioning.value = true;
    await wait(220);
  }

  currentRoomRuntime?.dispose();
  currentRoomRuntime = null;

  if (currentRoomGroup) {
    scene.remove(currentRoomGroup);
    disposeRoomGroup(currentRoomGroup);
    currentRoomGroup = null;
  }
  walkableMeshes.length = 0;
  roomNpcs.length = 0;

  const roomGroup = new THREE.Group();
  roomGroup.name = nextRoom.id;

  buildRoomShell(roomGroup, walkableMeshes, {
    ...nextRoom.size,
    ...(nextRoom.theme || {}),
  });

  (nextRoom.lights || []).forEach((l) => {
    const light = new THREE.PointLight(l.color, l.intensity, l.distance || 24);
    light.position.set(...l.pos);
    if (l.castShadow) light.castShadow = true;
    roomGroup.add(light);
  });

  nextRoom.buildInterior?.(roomGroup, walkableMeshes);

  loadingLabel.value = `${nextRoom.bannerName} 로딩 중...`;
  loadingProgress.value = 0;
  await loadRoomModels(roomGroup, nextRoom.models || [], (pct) => {
    if (mySeq === roomLoadSeq) loadingProgress.value = pct;
  });

  if (mySeq !== roomLoadSeq) {
    disposeRoomGroup(roomGroup);
    return;
  }

  // NPC 모델 자동 수집 (호흡 + 접근 시 시선 반응)
  collectRoomNpcs(roomGroup,roomNpcs);

  scene.add(roomGroup);
  currentRoomGroup = roomGroup;
  currentRoom = nextRoom;
  currentRoomRuntime = nextRoom.createRuntime?.({ group: roomGroup, camera }) || null;
  currentZoneBanner.value = nextRoom.bannerName;

  const returnOverride = fromRoomId ? nextRoom.returnSpawns?.[fromRoomId] : null;
  const spawnPos = returnOverride?.pos || nextRoom.spawnPos || [0, EYE_HEIGHT, 4];
  const spawnLookAt = returnOverride?.lookAt || nextRoom.spawnLookAt || [0, 1.5, 0];

  camera.position.set(...spawnPos);
  camera.lookAt(...spawnLookAt);
  velocityY = 0;
  isGrounded = true;

  loadingProgress.value = 100;

  if (useFade) {
    await wait(120);
    isTransitioning.value = false;
  }
};

const resumeWalk = () => {
  isGameModalOpen.value = false;
  resetMoveState();
  refreshHud();
  try {
    controls?.lock();
  } catch (e) {}
};

const pauseWalk = () => {
  exitThirdPerson();
  isGameModalOpen.value = true;
  resetMoveState();
  controls?.unlock();
};

const goToRoom = (roomId) => {
  return loadRoom(roomId, { fromRoomId: currentRoom?.id || null, useFade: true });
};

function captureView() {
  return currentRoom && camera ? {roomId:currentRoom.id,position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),seatId:seatedZone.value?.id} : null;
}
function prepareForGameExit() { clearCacheOnExit = true; pauseWalk(); }
defineExpose({ resumeWalk, pauseWalk, refreshHud, goToRoom, captureView, prepareForGameExit });

const sitOnSeat = (zone) => {
  if (!zone || !camera) return;
  exitThirdPerson();
  savedStandPos.copy(camera.position);
  seatTargetPos.set(...zone.sitPos);
  seatedZone.value = zone;
  resetMoveState();
  velocityY = 0;
  camera.position.copy(seatTargetPos);
  camera.lookAt(...zone.lookAt);

  try {
    controls?.lock();
  } catch (e) {}
};

const standUpFromSeat = () => {
  if (!seatedZone.value || !camera) return;
  exitThirdPerson();
  camera.position.copy(savedStandPos);
  velocityY = 0;
  isGrounded = true;
  seatedZone.value = null;
};

const triggerOpenGame = (zone) => {
  if (!zone) return;
  exitThirdPerson();
  isGameModalOpen.value = true;
  resetMoveState();
  controls?.unlock();
  emit('open-game', zone.id);
};

const handleInteract = (zone) => {
  if (!zone || isTransitioning.value) return;
  if (zone.type === 'seat') {
    sitOnSeat(zone);
  } else if (zone.type === 'portal') {
    loadRoom(zone.id, { fromRoomId: currentRoom?.id || null, useFade: true });
  } else if (zone.type === 'vending') {
    const drinks = ['아이스 아메리카노 ☕', 'VIP 샴페인 🥂', '에너지 드링크 ⚡', '스파클링 워터 🫧'];
    const picked = drinks[Math.floor(Math.random() * drinks.length)];
    showHudNotice(`자판기에서 ${picked}를 뽑았습니다!`);
  } else if (zone.type === 'billiards') {
    const shots = ['나이스 브레이크 샷! 🎱', '3쿠션 성공! 🎱', '깔끔한 포켓 인! 🎱'];
    const picked = shots[Math.floor(Math.random() * shots.length)];
    showHudNotice(picked);
  } else if (zone.type === 'bartender') {
    const cocktails = [
      '돔 페리뇽 빈티지 샴페인 🥂',
      '아우레움 골드 마티니 🍸',
      '맥캘란 30년산 싱글몰트 🥃',
      '시그니처 로즈 칵테일 🍷',
    ];

    } else if (zone.type === 'photo-zone') {
    showHudNotice('📸 AUREUM VIP 스카이 야경 포토존에서 기념 촬영을 완료했습니다!');
    const picked = cocktails[Math.floor(Math.random() * cocktails.length)];
    showHudNotice(`VIP 바텐더가 ${picked}을(를) 서빙했습니다!`);
  } else if (zone.type === 'display-car') {
    const specs = [
      'AUREUM EDITION HYPERCAR — V12 6.5L 자연흡기 / 780마력 🏎️',
      'VIP 시즌 랭킹 1위 특별 전시 차량 (로즈 골드 메탈릭 한정판) ✨',
      '제로백 2.8초 · 최고 속도 355km/h 하이퍼카 🏁',
    ];
    const picked = specs[Math.floor(Math.random() * specs.length)];
    showHudNotice(picked);
  } else {
    triggerOpenGame(zone);
  }
};

const onKeyDown = (e) => {
  if (isOverlayOpen.value) return;

  if (e.code === 'KeyV' && !e.repeat) {
    enterThirdPerson();
    return;
  }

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
  if (e.code === 'KeyV') {
    exitThirdPerson();
    return;
  }

  if (e.code === 'KeyW') moveState.forward = false;
  if (e.code === 'KeyS') moveState.backward = false;
  if (e.code === 'KeyA') moveState.left = false;
  if (e.code === 'KeyD') moveState.right = false;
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
  scene.fog = new THREE.FogExp2(0x0b0b10, 0.011);

  camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 120);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  containerRef.value.appendChild(renderer.domElement);

  controls = new PointerLockControls(camera, renderer.domElement);
  renderer.domElement.addEventListener('click', () => {
    if (!isOverlayOpen.value) controls.lock();
  });

  const hemiLight = new THREE.HemisphereLight(0xffeeb1, 0x241616, 1.15);
  scene.add(hemiLight);

  playerAvatar = createPlayerAvatar();
  scene.add(playerAvatar);

  const params = new URLSearchParams(window.location.search);
  const startRoomId = ROOMS[props.restoreView?.roomId] ? props.restoreView.roomId : ROOMS[params.get('room')] ? params.get('room') : DEFAULT_ROOM_ID;
  loadRoom(startRoomId, { useFade: false }).then(() => {
    if(sceneDisposed || !props.restoreView || currentRoom?.id !== props.restoreView.roomId)return;
    camera.position.fromArray(props.restoreView.position);
    camera.quaternion.fromArray(props.restoreView.quaternion);
    if(props.restoreView.seatId){seatedZone.value=currentRoom.seats?.find(s=>s.id===props.restoreView.seatId)||null;seatTargetPos.copy(camera.position);}
  });

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', exitThirdPerson);
  window.addEventListener('resize', handleResize);

  const animate = () => {
    animationId = requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);

    if (isThirdPerson) {
      camera.getWorldDirection(camDir);
      const focusY = seatedZone.value ? seatTargetPos.y : savedFirstPersonPos.y - 0.15;
      let camX = savedFirstPersonPos.x - camDir.x * THIRD_PERSON_DIST;
      let camY = Math.max(0.4, focusY - camDir.y * THIRD_PERSON_DIST);
      let camZ = savedFirstPersonPos.z - camDir.z * THIRD_PERSON_DIST;

      if (currentRoom) {
        const halfW = currentRoom.size.width / 2 - 0.5;
        const halfD = currentRoom.size.depth / 2 - 0.5;
        camX = THREE.MathUtils.clamp(camX, -halfW, halfW);
        camZ = THREE.MathUtils.clamp(camZ, -halfD, halfD);
      }

      camera.position.set(camX, camY, camZ);
    } else if (seatedZone.value) {
      camera.position.lerp(seatTargetPos, Math.min(1, delta * 10));
    } else if (controls.isLocked && !isOverlayOpen.value && currentRoom) {
      const moveZ = Number(moveState.forward) - Number(moveState.backward);
      const moveX = Number(moveState.right) - Number(moveState.left);
      controls.moveForward(moveZ * MOVE_SPEED * delta);
      controls.moveRight(moveX * MOVE_SPEED * delta);

      const halfW = currentRoom.size.width / 2 - 0.85;
      const halfD = currentRoom.size.depth / 2 - 0.85;
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -halfW, halfW);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -halfD, halfD);

      currentRoom.clampPosition?.(camera.position, EYE_HEIGHT);

      raycaster.set(camera.position, downDir);
      const hits = raycaster.intersectObjects(walkableMeshes, false);
      const groundY = hits.length > 0 ? hits[0].point.y : 0;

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

    // NPC 호흡 & 접근 시 시선 반응
    const elapsed = clock.elapsedTime;
    updateRoomNpcs(roomNpcs,camera,delta,elapsed);
    currentRoomRuntime?.update(delta);

    // 현재 방의 포탈 / 게임 테이블 / 착석 구역 감지
    let closest = null;
    let minDist = Infinity;

    if (!seatedZone.value && !isThirdPerson && currentRoom && !isTransitioning.value) {
      const allZones = [
        ...(currentRoom.interactables || []),
        ...(currentRoom.seats || []),
      ];
      for (const zone of allZones) {
        const dx = camera.position.x - zone.pos[0];
        const dy = camera.position.y - EYE_HEIGHT - (zone.pos[1] || 0);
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

    // 계단 자동 페이드 & 층 이동 (걸어 올라갈수록 암전 -> 일정 구간 도달 시 자동 이동)
    if (currentRoom?.stairPortals?.length && !isTransitioning.value && !seatedZone.value && !isThirdPerson) {
      let maxFade = 0;
      const feetY = camera.position.y - EYE_HEIGHT;

      for (const sp of currentRoom.stairPortals) {
        const inX = camera.position.x >= sp.minX && camera.position.x <= sp.maxX;
        const inY = feetY >= (sp.minY ?? 0);
        if (inX && inY) {
          const t = THREE.MathUtils.clamp(
            (camera.position.z - sp.startZ) / (sp.triggerZ - sp.startZ),
            0,
            1
          );
          if (t > maxFade) maxFade = t;
          if (t >= 1) {
            stairFadeOpacity.value = 1;
            loadRoom(sp.targetRoomId, { fromRoomId: currentRoom.id, useFade: true });
            break;
          }
        }
      }
      if (!isTransitioning.value) {
        stairFadeOpacity.value = maxFade;
      }
    } else if (!isTransitioning.value && stairFadeOpacity.value !== 0) {
      stairFadeOpacity.value = 0;
    }

    renderer.render(scene, camera);
  };
  animate();
});

onUnmounted(() => {
  sceneDisposed = true;
  roomLoadSeq++;
  currentRoomRuntime?.dispose();
  currentRoomRuntime = null;
  cancelAnimationFrame(animationId);
  clearTimeout(deltaTimer);
  clearTimeout(noticeTimer);
  window.removeEventListener('casino:hud-sync', onExternalHudSync);
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('blur', exitThirdPerson);
  window.removeEventListener('resize', handleResize);
  if (currentRoomGroup) {
    scene?.remove(currentRoomGroup);
    disposeRoomGroup(currentRoomGroup);
  }
  if (playerAvatar) {
    scene?.remove(playerAvatar);
  }
  controls?.dispose();
  renderer?.dispose();
  if(clearCacheOnExit){
    disposeRoomGroup(scene);
    if(playerAvatar)disposeRoomGroup(playerAvatar);
    clearRoomModelCache();
    renderer?.forceContextLoss();
  }
});
</script>

<style scoped>

.stair-fade-overlay {
  position: fixed;
  inset: 0;
  background: #000;
  pointer-events: none;
  z-index: 45;
  transition: opacity 0.06s linear;
}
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
  font-size: 1.15rem;
  font-weight: bold;
  z-index: 30;
}

.transition-overlay {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #07070c;
  color: #f8e3a1;
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: 2px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.22s ease;
  z-index: 50;
}

.transition-overlay.active {
  opacity: 1;
  pointer-events: auto;
}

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

.interact-prompt.portal {
  border-color: rgba(125, 211, 252, 0.75);
  color: #e0f2fe;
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