<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { io } from 'socket.io-client';
import { useRouter } from 'vue-router';
import api from '../api';
import { lobbyRoom } from '../three/rooms/lobby/room.js';
import { entranceRoom } from '../three/rooms/entrance/room.js';
import { vipLoungeRoom } from '../three/rooms/vipLounge/room.js';
import { vipPoolRoom } from '../three/rooms/vipPool/room.js';
import { slotRoom } from '../three/rooms/slot/room.js';
import { baccaratRoom } from '../three/rooms/baccarat/room.js';
import { blackjackRoom } from '../three/rooms/blackjack/room.js';
import { pokerRoom } from '../three/rooms/poker/room.js';
import { rouletteRoom } from '../three/rooms/roulette/room.js';
import { buildRoomShell, disposeRoomGroup } from '../three/common/roomHelpers';
import { loadRoomModels } from '../three/common/modelLoader';
import { createRemotePlayersManager } from '../three/common/remotePlayers.js';
import { CCTV_FRAME, aimCctvCamera, createCctvCamera, createCctvProjector } from '../three/common/cctvProjection.js';

const OBSERVER_ROOM_ID = '__cctv_observer__';

const ADMIN_TABS = [
  { key: 'cctv', label: 'CCTV 관제', desc: '16채널 실시간 3D 감시' },
  { key: 'sales', label: '매출 대시보드', desc: '전체 매출 현황 및 게임별 수익 분석' },
  { key: 'users', label: '회원 관리', desc: '계정 상태 제어 및 칩 자산 관리' },
  { key: 'logs', label: '로그 · 이상거래', desc: '관리자 감사 이력 및 실시간 칩 거래 모니터링' },
  { key: 'inquiries', label: '문의 관리', desc: '고객 문의 확인 및 답변 처리' },
  { key: 'ops', label: '방 · 게임 · 공지/VIP', desc: '카지노 운영 정책, 테이블 및 티어 기준 관리' },
];

const CHART_PALETTE = ['#f3cf8b', '#38bdf8', '#34d399', '#fb7185', '#a78bfa', '#fb923c'];

const ADMIN_ROOMS = {
  lobby: lobbyRoom,
  entrance: entranceRoom,
  vipLounge: vipLoungeRoom,
  vipPool: vipPoolRoom,
  slot: slotRoom,
  baccarat: baccaratRoom,
  blackjack: blackjackRoom,
  poker: pokerRoom,
  roulette: rouletteRoom,
};

const CCTV_CHANNELS = [
  // 1. 입구 (1개)
  { id: 'CAM-01', code: 'CH 01', name: '1F 그랜드 입구', roomKey: 'entrance', floor: 1, pos: [6.8, 6.2, 12.5], target: [0, 1.4, -4.0] },
  // 2. 로비 (4개)
  { id: 'CAM-02', code: 'CH 02', name: '1F 메인 로비 (북동)', roomKey: 'lobby', floor: 1, pos: [11.5, 6.8, 11.5], target: [0, 1.5, 0] },
  { id: 'CAM-03', code: 'CH 03', name: '1F 메인 로비 (북서)', roomKey: 'lobby', floor: 1, pos: [11.5, 6.8, -11.5], target: [-2, 1.8, 2] },
  { id: 'CAM-04', code: 'CH 04', name: '1F 메인 로비 (남서)', roomKey: 'lobby', floor: 1, pos: [-11.5, 6.8, -11.5], target: [2, 1.5, 2] },
  { id: 'CAM-05', code: 'CH 05', name: '1F 메인 로비 (남동)', roomKey: 'lobby', floor: 1, pos: [-11.5, 6.8, 11.5], target: [2, 1.5, -2] },
  // 3. 게임방 (5개)
  { id: 'CAM-06', code: 'CH 06', name: '1F 슬롯 아케이드', roomKey: 'slot', floor: 1, pos: [6.2, 4.6, 6.8], target: [0, 1.8, -0.5] },
  { id: 'CAM-07', code: 'CH 07', name: '1F 바카라 전용실', roomKey: 'baccarat', floor: 1, pos: [6.8, 5.4, 6.8], target: [0, 1.2, -1.0] },
  { id: 'CAM-08', code: 'CH 08', name: '1F 블랙잭 홀', roomKey: 'blackjack', floor: 1, pos: [9.5, 6.0, 9.5], target: [0, 1.2, 0] },
  { id: 'CAM-09', code: 'CH 09', name: '1F 유러피안 룰렛실', roomKey: 'roulette', floor: 1, pos: [6.8, 5.4, 6.8], target: [0, 1.2, -1.0] },
  { id: 'CAM-10', code: 'CH 10', name: '2F 프라이빗 포커룸', roomKey: 'poker', floor: 2, pos: [8.5, 5.6, 8.5], target: [0, 1.2, 0] },
  // 4. VIP 라운지 (3개)
  { id: 'CAM-11', code: 'CH 11', name: '2F VIP 라운지 (중앙)', roomKey: 'vipLounge', floor: 2, pos: [20.0, 7.2, 16.0], target: [0, 1.5, -2.0] },
  { id: 'CAM-12', code: 'CH 12', name: '2F VIP 라운지 (무대)', roomKey: 'vipLounge', floor: 2, pos: [18.0, 7.0, -15.5], target: [-12.0, 1.8, 1.0] },
  { id: 'CAM-13', code: 'CH 13', name: '2F VIP 라운지 (쇼케이스)', roomKey: 'vipLounge', floor: 2, pos: [-18.0, 7.0, -15.5], target: [12.0, 1.5, 4.0] },
  // 5. VIP 수영장 (3개)
  { id: 'CAM-14', code: 'CH 14', name: '2F VIP 풀 (메인 수조)', roomKey: 'vipPool', floor: 2, pos: [15.2, 6.8, 19.5], target: [0, 1.2, -4.0] },
  { id: 'CAM-15', code: 'CH 15', name: '2F VIP 풀 (바·자쿠지)', roomKey: 'vipPool', floor: 2, pos: [-15.2, 6.8, 18.0], target: [8.0, 1.4, -10.0] },
  { id: 'CAM-16', code: 'CH 16', name: '2F VIP 풀 (데크·입구)', roomKey: 'vipPool', floor: 2, pos: [15.2, 6.8, -19.5], target: [-4.0, 1.4, 8.0] },
];

const globalThumbCache = (window.__CASHNO_CCTV_BACKGROUND_THUMBS__ ||= {});
const cctvProjectors = new Map(CCTV_CHANNELS.map(cam => [cam.id, createCctvProjector(cam)]));

const router = useRouter();

const activeTab = ref('cctv');
const viewMode = ref('cctv');
const activeCam = ref(CCTV_CHANNELS[0]);
const cctvThumbs = ref({ ...globalThumbCache });
const isCapturing = ref(false);
const isRefreshingData = ref(false);

const livePlayers = ref({});
const cctvConnected = ref(false);
const salesLoadError = ref(false);

const statusBanner = ref('');
const errorBanner = ref('');
const canvasHost = ref(null);

const users = ref([]);
const userKeyword = ref('');
const userStatusFilter = ref('ALL');
const chipAdjustMap = ref({});
const sales = ref({ totals: {}, byGame: [], daily: [] });
const auditLogs = ref([]);
const chipTxs = ref([]);
const txTypeFilter = ref('');
const minTxAmount = ref(0);
const inquiries = ref([]);
const inquiryStatusFilter = ref('ALL');
const replyDrafts = ref({});
const ops = ref({ rooms: [], games: [], vipTiers: [], notice: {} });
const noticeForm = ref({ title: '', message: '', level: 'INFO' });

let singleScene = null;
let singleCamera = null;
let singleRenderer = null;
let singleOrbit = null;
let singleRoomGroup = null;
let singleClock = null;
let remotePlayers = null;
let animFrameId = null;

let captureRenderer = null;
let captureToken = 0;
let isDisposed = false;
let cctvSocket = null;

const menuOpen = ref(false);
let closeMenuTimer = null;
let bannerTimer = null;

// --- 공통 포맷터 ---
function formatNum(val) {
  const n = Number(val ?? 0);
  return Number.isFinite(n) ? n.toLocaleString('ko-KR') : '0';
}

function formatSignedNum(val) {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '0';
  return `${n > 0 ? '+' : ''}${n.toLocaleString('ko-KR')}`;
}

function formatPercent(numerator, denominator) {
  const den = Number(denominator ?? 0);
  if (!den) return '0.0%';
  return `${((Number(numerator ?? 0) / den) * 100).toFixed(1)}%`;
}

function formatDateTime(val) {
  if (!val) return '-';
  if (Array.isArray(val)) {
    const [y, m = 1, d = 1, hh = 0, mm = 0, ss = 0] = val;
    const pad = (x) => String(x).padStart(2, '0');
    return `${y}-${pad(m)}-${pad(d)} ${pad(hh)}:${pad(mm)}:${pad(ss)}`;
  }
  return String(val).replace('T', ' ').slice(0, 19);
}

// --- 공통 계산 데이터 ---
const currentTabMeta = computed(
  () => ADMIN_TABS.find((t) => t.key === activeTab.value) || ADMIN_TABS[0],
);

const totalLiveCount = computed(() => Object.keys(livePlayers.value).length);

function isUserOnline(u) {
  return Object.values(livePlayers.value).some(
    (p) => (p.userId != null && p.userId === u.user_id) || (p.nickname && p.nickname === u.nickname),
  );
}

// --- 매출 대시보드 계산 ---
const salesTotals = computed(() => {
  const totalBet = Number(sales.value?.totals?.total_bet ?? 0);
  const totalPayout = Number(sales.value?.totals?.total_payout ?? 0);
  const netProfit = Number(sales.value?.totals?.house_net_profit ?? (totalBet - totalPayout));
  const rtp = totalBet > 0 ? (totalPayout / totalBet) * 100 : 0;
  const holdRate = totalBet > 0 ? (netProfit / totalBet) * 100 : 0;
  return { totalBet, totalPayout, netProfit, rtp, holdRate };
});

const salesByGameEnriched = computed(() => {
  const list = Array.isArray(sales.value?.byGame) ? sales.value.byGame : [];
  const totalBetAll = list.reduce((acc, g) => acc + Math.max(0, Number(g.total_bet ?? 0)), 0);
  return list.map((g, idx) => {
    const bet = Number(g.total_bet ?? 0);
    const payout = Number(g.total_payout ?? 0);
    const profit = Number(g.house_net_profit ?? (bet - payout));
    const share = totalBetAll > 0 ? (bet / totalBetAll) * 100 : 0;
    const rtp = bet > 0 ? (payout / bet) * 100 : 0;
    const edge = bet > 0 ? (profit / bet) * 100 : 0;
    return {
      ...g,
      bet,
      payout,
      profit,
      share,
      rtp,
      edge,
      color: CHART_PALETTE[idx % CHART_PALETTE.length],
    };
  });
});

const topRevenueGame = computed(() => {
  if (salesByGameEnriched.value.length === 0) return null;
  return [...salesByGameEnriched.value].sort((a, b) => b.profit - a.profit)[0];
});

const maxBarValue = computed(() => {
  const vals = salesByGameEnriched.value.flatMap((g) => [g.bet, g.payout, Math.abs(g.profit)]);
  return Math.max(100, ...vals);
});

function barHeightPct(val) {
  const abs = Math.abs(Number(val ?? 0));
  if (abs === 0) return 2;
  return Math.max(6, Math.round((abs / maxBarValue.value) * 100));
}

// SVG 도넛 차트 세그먼트 (r = 56, C = 351.86)
const DONUT_RADIUS = 56;
const DONUT_CIRC = 2 * Math.PI * DONUT_RADIUS;

const donutSegments = computed(() => {
  const list = salesByGameEnriched.value;
  const total = list.reduce((sum, g) => sum + Math.max(0, g.bet), 0);
  if (total <= 0) return [];
  let accRatio = 0;
  return list.map((g) => {
    const ratio = Math.max(0, g.bet) / total;
    const seg = {
      key: g.game_code || g.game_name,
      name: g.game_name,
      color: g.color,
      bet: g.bet,
      share: g.share,
      dashArray: `${ratio * DONUT_CIRC} ${DONUT_CIRC}`,
      dashOffset: -accRatio * DONUT_CIRC,
    };
    accRatio += ratio;
    return seg;
  });
});

const salesDailyList = computed(() => {
  const list = Array.isArray(sales.value?.daily) ? sales.value.daily : [];
  return list.slice(0, 10).reverse().map((d) => ({
    label: String(d.sales_date || d.stat_date || d.date || d.day || '').slice(5, 10) || '-',
    bet: Number(d.total_bet ?? 0),
    profit: Number(d.house_net_profit ?? 0),
  }));
});

const maxDailyBet = computed(() =>
  Math.max(100, ...salesDailyList.value.map((d) => Math.max(d.bet, Math.abs(d.profit)))),
);

// --- 회원 관리 계산 ---
const userSummary = computed(() => {
  const total = users.value.length;
  const active = users.value.filter((u) => u.status === 'ACTIVE').length;
  const suspended = total - active;
  const totalChips = users.value.reduce((sum, u) => sum + Number(u.chip_balance ?? 0), 0);
  return { total, active, suspended, totalChips };
});

const filteredUsers = computed(() => {
  const kw = userKeyword.value.trim().toLowerCase();
  return users.value.filter((u) => {
    if (userStatusFilter.value !== 'ALL' && u.status !== userStatusFilter.value) return false;
    if (!kw) return true;
    return (
      String(u.email ?? '').toLowerCase().includes(kw) ||
      String(u.nickname ?? '').toLowerCase().includes(kw) ||
      String(u.user_id ?? '').includes(kw)
    );
  });
});

// --- 로그 / 거래 계산 ---
const txSummary = computed(() => {
  let inflow = 0;
  let outflow = 0;
  chipTxs.value.forEach((t) => {
    const amt = Number(t.amount ?? 0);
    if (amt >= 0) inflow += amt;
    else outflow += Math.abs(amt);
  });
  return { count: chipTxs.value.length, inflow, outflow };
});

// --- 문의 관리 계산 ---
const inquirySummary = computed(() => {
  const total = inquiries.value.length;
  const answered = inquiries.value.filter((i) => i.status === 'ANSWERED').length;
  return { total, answered, pending: total - answered };
});

const filteredInquiries = computed(() => {
  if (inquiryStatusFilter.value === 'ALL') return inquiries.value;
  if (inquiryStatusFilter.value === 'PENDING') {
    return inquiries.value.filter((i) => i.status !== 'ANSWERED');
  }
  return inquiries.value.filter((i) => i.status === 'ANSWERED');
});

// --- CCTV 및 네비게이션 ---
function getRoomIdByKey(roomKey) {
  return ADMIN_ROOMS[roomKey]?.id || roomKey;
}

function getPlayersInRoom(roomKey) {
  const targetRoomId = getRoomIdByKey(roomKey);
  return Object.values(livePlayers.value).filter(
    (p) => p && (p.roomId === targetRoomId || p.roomId === roomKey),
  );
}

const gridPlayers = computed(() => Object.fromEntries(CCTV_CHANNELS.map(cam => {
  const players = getPlayersInRoom(cam.roomKey);
  const project = cctvProjectors.get(cam.id);
  const markers = players.flatMap(player => {
    const style = project(player.position);
    return style ? [{ id: player.socketId, name: player.nickname, style }] : [];
  });
  return [cam.id, { players, markers }];
})));

function updateCctvPlayer(player) {
  if (!remotePlayers) return;
  const roomId = getRoomIdByKey(player.roomId);
  remotePlayers.upsertPlayer(roomId === player.roomId ? player : { ...player, roomId });
}

const activeCamPlayers = computed(() =>
  activeCam.value ? getPlayersInRoom(activeCam.value.roomKey) : [],
);

function goBackToGame() {
  if (window.history.length > 1) {
    router.back();
  } else {
    router.push('/');
  }
}

function openSideMenu() {
  if (closeMenuTimer) {
    clearTimeout(closeMenuTimer);
    closeMenuTimer = null;
  }
  menuOpen.value = true;
}

function scheduleCloseSideMenu() {
  if (closeMenuTimer) clearTimeout(closeMenuTimer);
  closeMenuTimer = setTimeout(() => {
    menuOpen.value = false;
  }, 180);
}

function notify(msg, isError = false) {
  if (bannerTimer) clearTimeout(bannerTimer);
  if (isError) {
    errorBanner.value = msg;
    statusBanner.value = '';
  } else {
    statusBanner.value = msg;
    errorBanner.value = '';
  }
  bannerTimer = setTimeout(() => {
    statusBanner.value = '';
    errorBanner.value = '';
  }, 3500);
}

function initCctvSocket() {
  const realtimeUrl = `http://${window.location.hostname}:3001`;
  cctvSocket = io(realtimeUrl, { transports: ['websocket', 'polling'] });

  const upsertLivePlayer = (p) => {
    if (!p?.socketId || p.socketId === cctvSocket?.id || p.roomId === OBSERVER_ROOM_ID) return;
    livePlayers.value = { ...livePlayers.value, [p.socketId]: p };
    updateCctvPlayer(p);
  };

  cctvSocket.on('connect', () => {
    cctvConnected.value = true;
    cctvSocket.emit('lobby:join', {
      userId: null,
      nickname: 'CCTV_MONITOR',
      roomId: OBSERVER_ROOM_ID,
      position: { x: 0, y: -999, z: 0 },
      rotationY: 0,
    });
  });

  cctvSocket.on('disconnect', () => {
    cctvConnected.value = false;
    livePlayers.value = {};
    remotePlayers?.dispose();
  });

  cctvSocket.on('lobby:players', (list) => {
    if (!Array.isArray(list)) return;
    const nextMap = {};
    list.forEach((p) => {
      if (!p?.socketId || p.socketId === cctvSocket?.id || p.roomId === OBSERVER_ROOM_ID) return;
      nextMap[p.socketId] = p;
      updateCctvPlayer(p);
    });
    for (const socketId of Object.keys(livePlayers.value)) {
      if (!nextMap[socketId]) remotePlayers?.removePlayer(socketId);
    }
    livePlayers.value = nextMap;
  });

  cctvSocket.on('lobby:playerJoined', upsertLivePlayer);
  cctvSocket.on('lobby:playerMoved', upsertLivePlayer);

  cctvSocket.on('lobby:playerAction', ({ socketId, action, timeScale }) => {
    if (socketId && socketId !== cctvSocket?.id) {
      remotePlayers?.triggerPlayerAction(socketId, action, timeScale);
    }
  });

  cctvSocket.on('chat:message', (data) => {
    if (!data?.socketId || !data?.message) return;
    remotePlayers?.showChatBubble?.(data.socketId, data.message);
  });

  cctvSocket.on('lobby:playerLeft', ({ socketId }) => {
    if (!socketId) return;
    if (livePlayers.value[socketId]) {
      const next = { ...livePlayers.value };
      delete next[socketId];
      livePlayers.value = next;
    }
    remotePlayers?.removePlayer(socketId);
  });
}

async function createRoomGroup(roomKey = 'lobby', { enableShadow = true } = {}) {
  const roomDef = ADMIN_ROOMS[roomKey] || lobbyRoom;
  if (!roomDef) return null;

  const walkableMeshes = [];
  const roomGroup = new THREE.Group();
  roomGroup.name = roomDef.id || roomKey;

  buildRoomShell(roomGroup, walkableMeshes, {
    ...(roomDef.size || { width: 26, height: 8.2, depth: 26 }),
    ...(roomDef.theme || {}),
  });

  (roomDef.lights || []).forEach((l) => {
    const light = new THREE.PointLight(l.color, l.intensity ?? 40, l.distance || 24);
    if (Array.isArray(l.pos)) light.position.set(...l.pos);
    roomGroup.add(light);
  });

  roomDef.buildInterior?.(roomGroup, walkableMeshes);

  if (Array.isArray(roomDef.models) && roomDef.models.length > 0) {
    await loadRoomModels(roomGroup, roomDef.models, () => {});
  }

  if (enableShadow) {
    roomGroup.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }

  return roomGroup;
}

function disposeSingleView() {
  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }
  remotePlayers?.dispose();
  remotePlayers = null;
  if (singleRoomGroup) {
    disposeRoomGroup(singleRoomGroup);
    singleRoomGroup = null;
  }
  if (singleOrbit) {
    singleOrbit.dispose();
    singleOrbit = null;
  }
  if (singleRenderer) {
    singleRenderer.dispose();
    singleRenderer = null;
  }
  singleScene = null;
  singleCamera = null;
  singleClock = null;
}

async function captureAllCctvFeeds({ force = false } = {}) {
  const myToken = ++captureToken;
  const targetCams = force
    ? CCTV_CHANNELS
    : CCTV_CHANNELS.filter((cam) => !globalThumbCache[cam.id]);

  if (targetCams.length === 0) return;

  isCapturing.value = true;

  if (!captureRenderer) {
    captureRenderer = new THREE.WebGLRenderer({
      antialias: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    captureRenderer.setSize(CCTV_FRAME.width, CCTV_FRAME.height);
    captureRenderer.shadowMap.enabled = false;
  }

  const capScene = new THREE.Scene();
  capScene.background = new THREE.Color(0x0b0d12);
  capScene.add(new THREE.HemisphereLight(0xfff5e4, 0x2d241c, 1.25));
  const dirLight = new THREE.DirectionalLight(0xffe7bd, 1.3);
  dirLight.position.set(18, 30, 14);
  capScene.add(dirLight);

  const capCamera = createCctvCamera();

  const groupedByRoom = targetCams.reduce((acc, cam) => {
    (acc[cam.roomKey] ||= []).push(cam);
    return acc;
  }, {});

  const roomEntries = Object.entries(groupedByRoom).sort(([keyA], [keyB]) => {
    return getPlayersInRoom(keyB).length - getPlayersInRoom(keyA).length;
  });

  try {
    for (const [roomKey, cams] of roomEntries) {
      if (myToken !== captureToken || isDisposed || viewMode.value !== 'cctv') break;

      const roomGroup = await createRoomGroup(roomKey, { enableShadow: false });
      if (myToken !== captureToken || isDisposed || viewMode.value !== 'cctv') {
        if (roomGroup) disposeRoomGroup(roomGroup);
        break;
      }

      if (roomGroup) capScene.add(roomGroup);

      await new Promise((resolve) => requestAnimationFrame(resolve));

      for (const cam of cams) {
        if (myToken !== captureToken || isDisposed) break;
        aimCctvCamera(capCamera, cam);
        captureRenderer.render(capScene, capCamera);
        const dataUrl = captureRenderer.domElement.toDataURL('image/jpeg', 0.72);
        globalThumbCache[cam.id] = dataUrl;
        cctvThumbs.value = { ...cctvThumbs.value, [cam.id]: dataUrl };
      }

      if (roomGroup) {
        capScene.remove(roomGroup);
        disposeRoomGroup(roomGroup);
      }
    }
  } finally {
    if (myToken === captureToken) {
      isCapturing.value = false;
    }
  }
}

async function openCameraSingle(cam) {
  captureToken++;
  isCapturing.value = false;

  activeCam.value = cam;
  viewMode.value = 'single';
  const requestToken = captureToken;
  await nextTick();

  if (requestToken !== captureToken) return;
  disposeSingleView();
  if (!canvasHost.value || isDisposed) return;

  const width = canvasHost.value.clientWidth || 1280;
  const height = canvasHost.value.clientHeight || 720;

  singleScene = new THREE.Scene();
  singleScene.background = new THREE.Color(0x0b0d12);

  singleCamera = new THREE.PerspectiveCamera(58, width / height, 0.1, 300);
  singleCamera.position.set(...cam.pos);

  singleRenderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  singleRenderer.setSize(width, height);
  singleRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  singleRenderer.shadowMap.enabled = false;

  singleOrbit = new OrbitControls(singleCamera, singleRenderer.domElement);
  singleOrbit.enableDamping = true;
  singleOrbit.target.set(...cam.target);
  singleOrbit.update();

  singleScene.add(new THREE.HemisphereLight(0xfff5e4, 0x2d241c, 1.2));
  const dirLight = new THREE.DirectionalLight(0xffe7bd, 1.35);
  dirLight.position.set(18, 30, 14);
  singleScene.add(dirLight);

  singleRenderer.domElement.style.display = 'block';
  singleRenderer.domElement.style.width = '100%';
  singleRenderer.domElement.style.height = '100%';
  canvasHost.value.innerHTML = '';
  canvasHost.value.appendChild(singleRenderer.domElement);

  const roomGroup = await createRoomGroup(cam.roomKey, { enableShadow: false });
  if (isDisposed || requestToken !== captureToken || viewMode.value !== 'single' || !singleScene) {
    if (roomGroup) disposeRoomGroup(roomGroup);
    return;
  }

  singleRoomGroup = roomGroup;
  singleScene.add(singleRoomGroup);

  const targetRoomId = getRoomIdByKey(cam.roomKey);
  remotePlayers = createRemotePlayersManager(singleScene, targetRoomId);
  remotePlayers.setCurrentRoom(targetRoomId);
  Object.values(livePlayers.value).forEach(updateCctvPlayer);

  singleClock = new THREE.Clock();
  const animate = () => {
    animFrameId = requestAnimationFrame(animate);
    const delta = Math.min(singleClock.getDelta(), 0.05);
    singleOrbit?.update();
    remotePlayers?.update(delta);
    singleRenderer?.render(singleScene, singleCamera);
  };
  animate();
}

async function backToGrid() {
  captureToken++;
  disposeSingleView();
  viewMode.value = 'cctv';
  await nextTick();
  captureAllCctvFeeds({ force: false });
}

function refreshCctvThumbs() {
  captureAllCctvFeeds({ force: true });
}

async function loadAllData() {
  isRefreshingData.value = true;
  try {
    const results = await Promise.allSettled([
      api.get('/admin/users'),
      api.get('/admin/sales/summary'),
      api.get('/admin/logs'),
      api.get('/admin/chip-transactions'),
      api.get('/admin/inquiries'),
      api.get('/admin/operations/overview'),
    ]);

    const [usersRes, salesRes, logsRes, txRes, inqRes, opsRes] = results;
    const failedMessages = [];

    if (usersRes.status === 'fulfilled') {
      users.value = usersRes.value.data?.data || [];
    } else {
      failedMessages.push(`회원 조회: ${usersRes.reason?.response?.data?.message || usersRes.reason?.message || '오류'}`);
    }

    salesLoadError.value = salesRes.status === 'rejected';
    if (salesRes.status === 'fulfilled') {
      sales.value = salesRes.value.data?.data || { totals: {}, byGame: [], daily: [] };
    }

    if (logsRes.status === 'fulfilled') {
      auditLogs.value = logsRes.value.data?.data || [];
    } else {
      failedMessages.push(`로그 조회: ${logsRes.reason?.response?.data?.message || logsRes.reason?.message || '오류'}`);
    }

    if (txRes.status === 'fulfilled') {
      chipTxs.value = txRes.value.data?.data || [];
    } else {
      failedMessages.push(`거래 조회: ${txRes.reason?.response?.data?.message || txRes.reason?.message || '오류'}`);
    }

    if (inqRes.status === 'fulfilled') {
      inquiries.value = inqRes.value.data?.data || [];
    } else {
      failedMessages.push(`문의 조회: ${inqRes.reason?.response?.data?.message || inqRes.reason?.message || '오류'}`);
    }

    if (opsRes.status === 'fulfilled') {
      ops.value = opsRes.value.data?.data || { rooms: [], games: [], vipTiers: [], notice: {} };
      if (ops.value.notice) {
        noticeForm.value = {
          title: ops.value.notice.title || '',
          message: ops.value.notice.message || '',
          level: ops.value.notice.level || 'INFO',
        };
      }
    } else {
      failedMessages.push(`운영 조회: ${opsRes.reason?.response?.data?.message || opsRes.reason?.message || '오류'}`);
    }

    if (failedMessages.length > 0) {
      notify(failedMessages.join(' / '), true);
    }
  } finally {
    isRefreshingData.value = false;
  }
}

async function toggleUserStatus(u) {
  const nextStatus = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
  await api.patch(`/admin/users/${u.user_id}/status`, { status: nextStatus });
  await loadAllData();
  notify(`${u.nickname} 계정 상태가 ${nextStatus}로 변경되었습니다.`);
}

async function applyChipAdjust(u, presetAmount = null) {
  const amount = presetAmount !== null ? presetAmount : Number(chipAdjustMap.value[u.user_id] || 0);
  if (!Number.isSafeInteger(amount) || amount === 0) {
    notify('조정할 칩 금액을 입력해 주세요.', true);
    return;
  }
  try {
    await api.post(`/admin/users/${u.user_id}/chips`, { amount, memo: '관리자 수동 칩 조정' });
  } catch (error) {
    notify(error.response?.data?.message || '칩 조정을 저장하지 못했습니다.', true);
    return;
  }
  chipAdjustMap.value[u.user_id] = 0;
  await loadAllData();
  notify(`${u.nickname} 칩이 ${formatSignedNum(amount)}만큼 조정되었습니다.`);
}

async function replyInquiry(inq) {
  const text = (replyDrafts.value[inq.inquiry_id] || '').trim();
  if (!text) {
    notify('답변 내용을 입력해 주세요.', true);
    return;
  }
  await api.post(`/admin/inquiries/${inq.inquiry_id}/reply`, {
    adminReply: text,
    status: 'ANSWERED',
  });
  replyDrafts.value[inq.inquiry_id] = '';
  await loadAllData();
  notify('문의 답변이 등록되었습니다.');
}

async function changeRoomStatus(room, status) {
  await api.patch(`/admin/rooms/${room.room_id}/status`, { status });
  await loadAllData();
  notify(`방 #${room.room_id} 상태가 ${status}로 변경되었습니다.`);
}

async function saveGameConfig(game) {
  try {
    await api.patch(`/admin/games/${game.game_code}/config`, {
      isActive: game.is_active ? 1 : 0,
      defaultMinBet: game.default_min_bet,
      defaultMaxBet: game.default_max_bet,
    });
  } catch (error) {
    notify(error.response?.data?.message || '게임 설정을 저장하지 못했습니다.', true);
    return;
  }
  await loadAllData();
  notify(`${game.game_name} 설정이 저장되었습니다.`);
}

async function saveNotice() {
  await api.put('/admin/notice', noticeForm.value);
  await loadAllData();
  notify('공지 사항이 저장되었습니다.');
}

async function filterChipTxs() {
  const res = await api.get('/admin/chip-transactions', {
    params: {
      txType: txTypeFilter.value || undefined,
      minAmount: minTxAmount.value > 0 ? minTxAmount.value : undefined,
    },
  });
  chipTxs.value = res.data.data || [];
}

async function switchTab(tab) {
  activeTab.value = tab;
  if (tab === 'cctv') {
    disposeSingleView();
    viewMode.value = 'cctv';
    await nextTick();
    captureAllCctvFeeds({ force: false });
  } else {
    captureToken++;
    isCapturing.value = false;
    disposeSingleView();
  }
}

onMounted(async () => {
  initCctvSocket();
  loadAllData();
  await nextTick();
  if (activeTab.value === 'cctv') {
    captureAllCctvFeeds({ force: false });
  }
});

onBeforeUnmount(() => {
  isDisposed = true;
  captureToken++;
  if (bannerTimer) clearTimeout(bannerTimer);
  disposeSingleView();
  if (captureRenderer) {
    captureRenderer.dispose();
    captureRenderer = null;
  }
  cctvSocket?.disconnect();
  cctvSocket = null;
});
</script>

<template>
  <section class="admin-shell" :class="{ 'menu-collapsed': !menuOpen }">
    <div class="left-edge-trigger" @mouseenter="openSideMenu"></div>
    <aside
      class="side-drawer"
      :class="{ open: menuOpen }"
      @mouseenter="openSideMenu"
      @mouseleave="scheduleCloseSideMenu"
    >
      <div class="drawer-brand">
        <span class="brand-logo">CASH-NO</span>
        <span class="brand-sub">ADMIN CONSOLE</span>
      </div>
      <nav class="side-nav">
        <button
          v-for="tab in ADMIN_TABS"
          :key="tab.key"
          :class="{ active: activeTab === tab.key }"
          @click="switchTab(tab.key); menuOpen = false"
        >
          {{ tab.label }}
        </button>
        <div class="side-divider"></div>
        <button class="exit-game-btn" @click="goBackToGame">← 게임으로 돌아가기</button>
      </nav>
    </aside>

    <main class="main-area" :class="{ 'cctv-full': activeTab === 'cctv' }">
      <p v-if="statusBanner" class="banner ok">✓ {{ statusBanner }}</p>
      <p v-if="errorBanner" class="banner err">⚠ {{ errorBanner }}</p>
      <p v-if="salesLoadError && activeTab === 'sales'" class="banner err" role="status">
        매출 데이터를 불러오지 못했어요.
      </p>

      <!-- 16채널 풀스크린 CCTV 뷰 -->
      <template v-if="activeTab === 'cctv'">
        <div v-if="viewMode === 'cctv'" class="cctv-full-grid">
          <div
            v-for="(cam, idx) in CCTV_CHANNELS"
            :key="cam.id"
            class="cctv-cell"
            :class="{ 'has-players': gridPlayers[cam.id].players.length > 0 }"
            @click="openCameraSingle(cam)"
          >
            <div v-if="cctvThumbs[cam.id]" class="cctv-shot">
              <img :src="cctvThumbs[cam.id]" :alt="cam.name" />
              <span v-for="marker in gridPlayers[cam.id].markers" :key="marker.id"
                class="cctv-player-marker" :style="marker.style">{{ marker.name }}</span>
            </div>
            <div v-else class="cctv-wait">{{ cam.code }} 로딩 중...</div>

            <div class="cctv-top">
              <span>{{ cam.code }} · {{ cam.name }}</span>
              <span class="top-right-badges">
                <span v-if="gridPlayers[cam.id].players.length > 0" class="live-user-badge">
                  ● {{ gridPlayers[cam.id].players.length }}명 ({{ gridPlayers[cam.id].players.map((p) => p.nickname).join(', ') }})
                </span>
                <span v-if="cctvConnected" class="rec">● REC</span>
                <span v-else>연결 중</span>
              </span>
            </div>
            <div class="cctv-bottom">
              <span class="cam-idx">{{ idx + 1 }}</span>
              <span class="cam-fl">{{ cam.floor }}F</span>
            </div>
          </div>
        </div>

        <div v-else class="single-cam-wrap">
          <div class="single-top-bar">
            <button class="back-btn" @click="backToGrid">← 16CH ({{ activeCam.code }} · {{ activeCam.name }})</button>
            <span v-if="!cctvConnected" class="single-empty-chip">실시간 서버 연결 중</span>
            <span v-else-if="activeCamPlayers.length > 0" class="single-live-chip">
              🟢 실시간 감시 중 · {{ activeCamPlayers.length }}명 ({{ activeCamPlayers.map((p) => p.nickname).join(', ') }})
            </span>
            <span v-else class="single-empty-chip">현재 접속 유저 없음</span>
          </div>
          <div ref="canvasHost" class="single-canvas"></div>
        </div>
      </template>

      <!-- CCTV 외 관리자 대시보드 공통 래퍼 -->
      <div v-else class="dashboard-wrap">
        <header class="dash-header">
          <div>
            <div class="dash-kicker">CASH-NO GRAND CASINO · MANAGEMENT</div>
            <h1 class="dash-title">{{ currentTabMeta.label }}</h1>
            <p class="dash-desc">{{ currentTabMeta.desc }}</p>
          </div>
          <div class="dash-header-right">
            <span class="live-pill">
              <span class="live-dot"></span>
              실시간 접속 {{ totalLiveCount }}명
            </span>
            <button class="btn-outline" :disabled="isRefreshingData" @click="loadAllData">
              {{ isRefreshingData ? '동기화 중...' : '↻ 새로고침' }}
            </button>
          </div>
        </header>

        <!-- 상단 빠른 탭 전환 바 -->
        <nav class="top-tab-bar">
          <button
            v-for="tab in ADMIN_TABS"
            :key="tab.key"
            class="top-tab-pill"
            :class="{ active: activeTab === tab.key }"
            @click="switchTab(tab.key)"
          >
            {{ tab.label }}
          </button>
        </nav>

        <!-- ==================== 1. 매출 관리 ==================== -->
        <section v-if="activeTab === 'sales'" class="tab-content">
          <!-- 대형 전체 매출 KPI 카드 -->
          <div class="kpi-grid kpi-4">
            <div class="kpi-card gold">
              <span class="kpi-label">전체 베팅 규모 (총 매출)</span>
              <div class="kpi-value">{{ formatNum(salesTotals.totalBet) }} <small>CHIPS</small></div>
              <div class="kpi-sub">전체 게임 누적 베팅 합계</div>
            </div>

            <div class="kpi-card profit" :class="{ negative: salesTotals.netProfit < 0 }">
              <span class="kpi-label">하우스 순수익 (NET PROFIT)</span>
              <div class="kpi-value">{{ formatSignedNum(salesTotals.netProfit) }} <small>CHIPS</small></div>
              <div class="kpi-sub">실현 수익률(Hold) <strong>{{ salesTotals.holdRate.toFixed(1) }}%</strong></div>
            </div>

            <div class="kpi-card sky">
              <span class="kpi-label">총 당첨 지급액 (PAYOUT)</span>
              <div class="kpi-value">{{ formatNum(salesTotals.totalPayout) }} <small>CHIPS</small></div>
              <div class="kpi-sub">평균 환수율(RTP) <strong>{{ salesTotals.rtp.toFixed(1) }}%</strong></div>
            </div>

            <div class="kpi-card neutral">
              <span class="kpi-label">최고 수익 게임</span>
              <div class="kpi-value small-val">{{ topRevenueGame?.game_name || '-' }}</div>
              <div class="kpi-sub">
                순수익 <strong>{{ formatSignedNum(topRevenueGame?.profit ?? 0) }}</strong> · 비중 {{ (topRevenueGame?.share ?? 0).toFixed(1) }}%
              </div>
            </div>
          </div>

          <!-- 게임별 차트 2종 (비교 막대 차트 + 매출 비중 도넛 차트) -->
          <div class="charts-grid">
            <!-- 게임별 베팅/지급/순수익 막대 차트 -->
            <div class="card">
              <div class="card-head">
                <div>
                  <h3>게임별 매출 비교 차트</h3>
                  <p class="card-sub">게임별 총 베팅, 총 지급, 하우스 순수익 비교</p>
                </div>
                <div class="chart-legend">
                  <span><i class="dot dot-bet"></i>총 베팅</span>
                  <span><i class="dot dot-pay"></i>총 지급</span>
                  <span><i class="dot dot-net"></i>순수익</span>
                </div>
              </div>

              <div v-if="salesByGameEnriched.length === 0" class="empty-state">
                집계된 게임 매출 데이터가 없습니다.
              </div>
              <div v-else class="grouped-bar-chart">
                <div v-for="g in salesByGameEnriched" :key="g.game_code" class="bar-group">
                  <div class="bar-stage">
                    <div class="bar-col">
                      <span class="bar-val">{{ formatNum(g.bet) }}</span>
                      <div class="bar-fill bar-bet" :style="{ height: barHeightPct(g.bet) + '%' }"></div>
                    </div>
                    <div class="bar-col">
                      <span class="bar-val">{{ formatNum(g.payout) }}</span>
                      <div class="bar-fill bar-pay" :style="{ height: barHeightPct(g.payout) + '%' }"></div>
                    </div>
                    <div class="bar-col">
                      <span class="bar-val" :class="g.profit >= 0 ? 'txt-pos' : 'txt-neg'">
                        {{ formatSignedNum(g.profit) }}
                      </span>
                      <div
                        class="bar-fill"
                        :class="g.profit >= 0 ? 'bar-net' : 'bar-loss'"
                        :style="{ height: barHeightPct(g.profit) + '%' }"
                      ></div>
                    </div>
                  </div>
                  <div class="bar-label">{{ g.game_name }}</div>
                </div>
              </div>
            </div>

            <!-- 게임별 베팅 비중 도넛 차트 -->
            <div class="card">
              <div class="card-head">
                <div>
                  <h3>게임별 베팅 비중</h3>
                  <p class="card-sub">전체 베팅액 대비 종목별 점유율</p>
                </div>
              </div>

              <div v-if="donutSegments.length === 0" class="empty-state">
                표시할 비중 데이터가 없습니다.
              </div>
              <div v-else class="donut-layout">
                <div class="donut-svg-wrap">
                  <svg viewBox="0 0 160 160" class="donut-svg">
                    <circle cx="80" cy="80" :r="DONUT_RADIUS" class="donut-track" />
                    <g transform="rotate(-90 80 80)">
                      <circle
                        v-for="seg in donutSegments"
                        :key="seg.key"
                        cx="80"
                        cy="80"
                        :r="DONUT_RADIUS"
                        fill="transparent"
                        :stroke="seg.color"
                        stroke-width="20"
                        :stroke-dasharray="seg.dashArray"
                        :stroke-dashoffset="seg.dashOffset"
                      />
                    </g>
                  </svg>
                  <div class="donut-center">
                    <span class="donut-center-label">TOTAL</span>
                    <strong>{{ formatNum(salesTotals.totalBet) }}</strong>
                  </div>
                </div>

                <div class="donut-legend-list">
                  <div v-for="seg in donutSegments" :key="seg.key" class="donut-legend-item">
                    <div class="legend-left">
                      <span class="legend-swatch" :style="{ background: seg.color }"></span>
                      <span class="legend-name">{{ seg.name }}</span>
                    </div>
                    <div class="legend-right">
                      <strong>{{ seg.share.toFixed(1) }}%</strong>
                      <span>{{ formatNum(seg.bet) }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 일별 매출 추이 (데이터가 있을 때만 노출) -->
          <div v-if="salesDailyList.length > 0" class="card">
            <div class="card-head">
              <div>
                <h3>최근 일별 베팅 추이</h3>
                <p class="card-sub">일자별 총 베팅 및 순수익 흐름</p>
              </div>
            </div>
            <div class="daily-bar-row">
              <div v-for="d in salesDailyList" :key="d.label" class="daily-col">
                <span class="daily-val">{{ formatNum(d.bet) }}</span>
                <div class="daily-track">
                  <div
                    class="daily-fill"
                    :style="{ height: Math.max(8, Math.round((d.bet / maxDailyBet) * 100)) + '%' }"
                  ></div>
                </div>
                <span class="daily-date">{{ d.label }}</span>
              </div>
            </div>
          </div>

          <!-- 게임별 상세 실적 테이블 -->
          <div class="card">
            <div class="card-head">
              <div>
                <h3>게임별 상세 매출 리포트</h3>
                <p class="card-sub">종목별 환수율(RTP)과 수익 기여도</p>
              </div>
            </div>
            <div class="table-wrap">
              <table class="lux-table">
                <thead>
                  <tr>
                    <th>게임 종목</th>
                    <th class="num">총 베팅</th>
                    <th class="num">총 지급</th>
                    <th class="num">하우스 순수익</th>
                    <th class="num">환수율 (RTP)</th>
                    <th class="num">수익률</th>
                    <th style="width: 180px">매출 비중</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="g in salesByGameEnriched" :key="g.game_code">
                    <td>
                      <span class="game-dot" :style="{ background: g.color }"></span>
                      <strong>{{ g.game_name }}</strong>
                    </td>
                    <td class="num">{{ formatNum(g.bet) }}</td>
                    <td class="num">{{ formatNum(g.payout) }}</td>
                    <td class="num">
                      <span class="pill" :class="g.profit > 0 ? 'pill-green' : g.profit < 0 ? 'pill-red' : 'pill-muted'">
                        {{ formatSignedNum(g.profit) }}
                      </span>
                    </td>
                    <td class="num">{{ g.rtp.toFixed(1) }}%</td>
                    <td class="num" :class="g.edge >= 0 ? 'txt-pos' : 'txt-neg'">{{ g.edge.toFixed(1) }}%</td>
                    <td>
                      <div class="share-cell">
                        <div class="share-bar">
                          <div class="share-fill" :style="{ width: g.share + '%', background: g.color }"></div>
                        </div>
                        <span>{{ g.share.toFixed(1) }}%</span>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- ==================== 2. 회원 관리 ==================== -->
        <section v-if="activeTab === 'users'" class="tab-content">
          <div class="kpi-grid kpi-4">
            <div class="kpi-card gold">
              <span class="kpi-label">전체 등록 회원</span>
              <div class="kpi-value">{{ formatNum(userSummary.total) }} <small>명</small></div>
              <div class="kpi-sub">활성 {{ userSummary.active }}명 · 정지 {{ userSummary.suspended }}명</div>
            </div>
            <div class="kpi-card profit">
              <span class="kpi-label">현재 게임 접속 중</span>
              <div class="kpi-value">{{ formatNum(totalLiveCount) }} <small>명</small></div>
              <div class="kpi-sub">실시간 멀티플레이 소켓 기준</div>
            </div>
            <div class="kpi-card sky">
              <span class="kpi-label">유저 총 보유 칩</span>
              <div class="kpi-value">{{ formatNum(userSummary.totalChips) }} <small>CHIPS</small></div>
              <div class="kpi-sub">전체 계정 칩 잔액 합계</div>
            </div>
            <div class="kpi-card neutral">
              <span class="kpi-label">평균 보유 칩</span>
              <div class="kpi-value">
                {{ formatNum(userSummary.total ? Math.round(userSummary.totalChips / userSummary.total) : 0) }}
                <small>CHIPS</small>
              </div>
              <div class="kpi-sub">1인당 평균 자산</div>
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <div class="toolbar-row">
                <input
                  v-model="userKeyword"
                  class="lux-input search-input"
                  placeholder="🔍 이메일, 닉네임, 회원 ID 검색..."
                />
                <div class="seg-group">
                  <button
                    :class="{ active: userStatusFilter === 'ALL' }"
                    @click="userStatusFilter = 'ALL'"
                  >
                    전체 ({{ userSummary.total }})
                  </button>
                  <button
                    :class="{ active: userStatusFilter === 'ACTIVE' }"
                    @click="userStatusFilter = 'ACTIVE'"
                  >
                    활성 ({{ userSummary.active }})
                  </button>
                  <button
                    :class="{ active: userStatusFilter === 'SUSPENDED' }"
                    @click="userStatusFilter = 'SUSPENDED'"
                  >
                    정지 ({{ userSummary.suspended }})
                  </button>
                </div>
              </div>
            </div>

            <div class="table-wrap">
              <table class="lux-table">
                <thead>
                  <tr>
                    <th style="width: 64px">ID</th>
                    <th>회원 정보</th>
                    <th>상태</th>
                    <th class="num">보유 칩</th>
                    <th>수동 칩 조정</th>
                    <th style="width: 110px">계정 제어</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="u in filteredUsers" :key="u.user_id">
                    <td class="mono">#{{ u.user_id }}</td>
                    <td>
                      <div class="user-cell">
                        <span class="user-avatar">{{ (u.nickname || '?').slice(0, 1).toUpperCase() }}</span>
                        <div>
                          <div class="user-nick">
                            {{ u.nickname }}
                            <span v-if="isUserOnline(u)" class="pill pill-green sm">● 접속중</span>
                          </div>
                          <div class="user-email">{{ u.email }}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span class="pill" :class="u.status === 'ACTIVE' ? 'pill-green' : 'pill-red'">
                        {{ u.status === 'ACTIVE' ? 'ACTIVE' : 'SUSPENDED' }}
                      </span>
                    </td>
                    <td class="num">
                      <strong class="gold-num">{{ formatNum(u.chip_balance) }}</strong>
                      <span class="unit">CHIPS</span>
                    </td>
                    <td>
                      <div class="inline-adjust">
                        <input
                          type="number"
                          v-model.number="chipAdjustMap[u.user_id]"
                          class="lux-input sm-input"
                          placeholder="+/- 칩"
                        />
                        <button class="btn-gold sm-btn" @click="applyChipAdjust(u)">반영</button>
                        <button class="btn-ghost sm-btn" @click="applyChipAdjust(u, 10000)">+1만</button>
                        <button class="btn-ghost sm-btn" @click="applyChipAdjust(u, -10000)">-1만</button>
                      </div>
                    </td>
                    <td>
                      <button
                        class="sm-btn"
                        :class="u.status === 'ACTIVE' ? 'btn-danger' : 'btn-success'"
                        @click="toggleUserStatus(u)"
                      >
                        {{ u.status === 'ACTIVE' ? '계정 정지' : '활성화' }}
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- ==================== 3. 로그 · 이상거래 ==================== -->
        <section v-if="activeTab === 'logs'" class="tab-content">
          <div class="kpi-grid kpi-3">
            <div class="kpi-card neutral">
              <span class="kpi-label">조회된 칩 거래 건수</span>
              <div class="kpi-value">{{ formatNum(txSummary.count) }} <small>건</small></div>
              <div class="kpi-sub">필터 기준 실시간 내역</div>
            </div>
            <div class="kpi-card profit">
              <span class="kpi-label">유입 합계 (WIN · CHARGE)</span>
              <div class="kpi-value">+{{ formatNum(txSummary.inflow) }} <small>CHIPS</small></div>
              <div class="kpi-sub">유저 계정 기준 플러스 변동</div>
            </div>
            <div class="kpi-card gold">
              <span class="kpi-label">차감 합계 (BET · EXCHANGE)</span>
              <div class="kpi-value">-{{ formatNum(txSummary.outflow) }} <small>CHIPS</small></div>
              <div class="kpi-sub">유저 계정 기준 마이너스 변동</div>
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <div>
                <h3>칩 거래 모니터링</h3>
                <p class="card-sub">베팅, 당첨, 충전, 환전 및 관리자 수동 조정 내역</p>
              </div>
              <div class="toolbar-row">
                <select v-model="txTypeFilter" class="lux-select">
                  <option value="">전체 거래 유형</option>
                  <option value="BET">BET (베팅)</option>
                  <option value="WIN">WIN (당첨 지급)</option>
                  <option value="CHARGE">CHARGE (충전)</option>
                  <option value="EXCHANGE">EXCHANGE (환전)</option>
                  <option value="ADMIN_ADJUST">ADMIN_ADJUST (관리자 조정)</option>
                </select>
                <input
                  type="number"
                  v-model.number="minTxAmount"
                  class="lux-input sm-input"
                  placeholder="최소 금액"
                />
                <button class="btn-gold" @click="filterChipTxs">조회</button>
              </div>
            </div>

            <div class="table-wrap">
              <table class="lux-table">
                <thead>
                  <tr>
                    <th style="width: 72px">ID</th>
                    <th style="width: 150px">회원</th>
                    <th style="width: 140px">거래 유형</th>
                    <th class="num" style="width: 150px">변동 금액</th>
                    <th>상세 메모</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="t in chipTxs" :key="t.tx_id">
                    <td class="mono">#{{ t.tx_id }}</td>
                    <td><strong>{{ t.nickname }}</strong></td>
                    <td>
                      <span
                        class="pill"
                        :class="{
                          'pill-green': t.tx_type === 'WIN',
                          'pill-amber': t.tx_type === 'BET',
                          'pill-sky': t.tx_type === 'CHARGE',
                          'pill-purple': t.tx_type === 'EXCHANGE',
                          'pill-gold': t.tx_type === 'ADMIN_ADJUST',
                        }"
                      >
                        {{ t.tx_type }}
                      </span>
                    </td>
                    <td class="num mono" :class="Number(t.amount) >= 0 ? 'txt-pos' : 'txt-neg'">
                      <strong>{{ formatSignedNum(t.amount) }}</strong>
                    </td>
                    <td class="muted-cell">{{ t.memo }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <div>
                <h3>관리자 감사 로그</h3>
                <p class="card-sub">관리자 계정의 시스템 변경 및 운영 조치 기록</p>
              </div>
              <span class="pill pill-muted">총 {{ auditLogs.length }}건</span>
            </div>
            <div class="table-wrap">
              <table class="lux-table">
                <thead>
                  <tr>
                    <th style="width: 185px">발생 시각</th>
                    <th style="width: 130px">관리자</th>
                    <th style="width: 170px">액션</th>
                    <th style="width: 150px">대상</th>
                    <th>상세 내용</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="l in auditLogs" :key="l.log_id">
                    <td class="mono muted-cell">{{ formatDateTime(l.created_at) }}</td>
                    <td><strong>{{ l.admin_nickname }}</strong></td>
                    <td><span class="pill pill-gold">{{ l.action_type }}</span></td>
                    <td class="mono">{{ l.target_type }} #{{ l.target_id }}</td>
                    <td>{{ l.detail }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- ==================== 4. 문의 관리 ==================== -->
        <section v-if="activeTab === 'inquiries'" class="tab-content">
          <div class="kpi-grid kpi-3">
            <div class="kpi-card neutral">
              <span class="kpi-label">전체 문의</span>
              <div class="kpi-value">{{ inquirySummary.total }} <small>건</small></div>
            </div>
            <div class="kpi-card gold">
              <span class="kpi-label">답변 대기</span>
              <div class="kpi-value">{{ inquirySummary.pending }} <small>건</small></div>
            </div>
            <div class="kpi-card profit">
              <span class="kpi-label">답변 완료</span>
              <div class="kpi-value">{{ inquirySummary.answered }} <small>건</small></div>
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <h3>고객 문의 목록</h3>
              <div class="seg-group">
                <button :class="{ active: inquiryStatusFilter === 'ALL' }" @click="inquiryStatusFilter = 'ALL'">전체</button>
                <button :class="{ active: inquiryStatusFilter === 'PENDING' }" @click="inquiryStatusFilter = 'PENDING'">답변 대기</button>
                <button :class="{ active: inquiryStatusFilter === 'ANSWERED' }" @click="inquiryStatusFilter = 'ANSWERED'">답변 완료</button>
              </div>
            </div>

            <div v-if="filteredInquiries.length === 0" class="empty-state">
              해당 조건의 문의 내역이 없습니다.
            </div>
            <div v-else class="inq-list">
              <article v-for="inq in filteredInquiries" :key="inq.inquiry_id" class="inq-item">
                <div class="inq-top">
                  <div class="inq-title-row">
                    <span class="pill" :class="inq.status === 'ANSWERED' ? 'pill-green' : 'pill-amber'">
                      {{ inq.status === 'ANSWERED' ? '답변 완료' : '답변 대기' }}
                    </span>
                    <h4>{{ inq.title }}</h4>
                  </div>
                  <span class="inq-author">작성자 · {{ inq.user_nickname }}</span>
                </div>
                <p class="inq-body">{{ inq.content }}</p>

                <div v-if="inq.admin_reply" class="inq-existing-reply">
                  <span class="reply-tag">등록된 답변</span>
                  <p>{{ inq.admin_reply }}</p>
                </div>

                <div class="inq-reply-row">
                  <input
                    v-model="replyDrafts[inq.inquiry_id]"
                    class="lux-input flex-1"
                    :placeholder="inq.admin_reply ? '수정할 답변 입력...' : '관리자 답변을 입력하세요...'"
                  />
                  <button class="btn-gold" @click="replyInquiry(inq)">답변 저장</button>
                </div>
              </article>
            </div>
          </div>
        </section>

        <!-- ==================== 5. 방 · 게임 · 공지/VIP ==================== -->
        <section v-if="activeTab === 'ops'" class="tab-content">
          <!-- 공지 설정 카드 -->
          <div class="card">
            <div class="card-head">
              <div>
                <h3>실시간 공지 설정</h3>
                <p class="card-sub">카지노 로비 및 공지 배너에 표시되는 운영 안내</p>
              </div>
            </div>
            <div class="notice-grid">
              <select v-model="noticeForm.level" class="lux-select">
                <option value="INFO">INFO (일반 안내)</option>
                <option value="WARNING">WARNING (주의)</option>
                <option value="URGENT">URGENT (긴급 점검)</option>
              </select>
              <input v-model="noticeForm.title" class="lux-input" placeholder="공지 제목 입력" />
              <input v-model="noticeForm.message" class="lux-input flex-2" placeholder="공지 상세 내용 입력" />
              <button class="btn-gold" @click="saveNotice">공지 저장</button>
            </div>
            <div v-if="noticeForm.title || noticeForm.message" class="notice-preview" :class="noticeForm.level.toLowerCase()">
              <span class="pill pill-gold">{{ noticeForm.level }}</span>
              <strong>{{ noticeForm.title || '제목 없음' }}</strong>
              <span>{{ noticeForm.message }}</span>
            </div>
          </div>

          <!-- 방 관리 + 게임 한도 -->
          <div class="ops-two-col">
            <div class="card">
              <div class="card-head">
                <div>
                  <h3>테이블 · 방 운영 관리</h3>
                  <p class="card-sub">개별 게임방 오픈 및 강제 종료 제어</p>
                </div>
                <span class="pill pill-muted">{{ ops.rooms.length }}개 방</span>
              </div>
              <div class="table-wrap">
                <table class="lux-table">
                  <thead>
                    <tr>
                      <th style="width: 60px">ID</th>
                      <th>방 제목</th>
                      <th>게임</th>
                      <th>상태</th>
                      <th style="width: 100px">제어</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="r in ops.rooms" :key="r.room_id">
                      <td class="mono">#{{ r.room_id }}</td>
                      <td><strong>{{ r.room_title }}</strong></td>
                      <td class="muted-cell">{{ r.game_name }}</td>
                      <td>
                        <span class="pill" :class="r.status === 'CLOSED' ? 'pill-red' : 'pill-green'">
                          {{ r.status }}
                        </span>
                      </td>
                      <td>
                        <button
                          class="sm-btn"
                          :class="r.status === 'CLOSED' ? 'btn-success' : 'btn-danger'"
                          @click="changeRoomStatus(r, r.status === 'CLOSED' ? 'OPEN' : 'CLOSED')"
                        >
                          {{ r.status === 'CLOSED' ? '재오픈' : '강제 종료' }}
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div class="card">
              <div class="card-head">
                <div>
                  <h3>게임 베팅 한도 및 활성화</h3>
                  <p class="card-sub">종목별 최소/최대 베팅 금액과 노출 여부 설정</p>
                </div>
              </div>
              <div class="table-wrap">
                <table class="lux-table">
                  <thead>
                    <tr>
                      <th>게임</th>
                      <th style="width: 72px">활성</th>
                      <th>최소 베팅</th>
                      <th>최대 베팅</th>
                      <th style="width: 76px">저장</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="g in ops.games" :key="g.game_code">
                      <td><strong>{{ g.game_name }}</strong></td>
                      <td>
                        <label class="switch">
                          <input
                            type="checkbox"
                            :checked="!!g.is_active"
                            @change="g.is_active = $event.target.checked ? 1 : 0"
                          />
                          <span class="slider"></span>
                        </label>
                      </td>
                      <td><input type="number" v-model.number="g.default_min_bet" class="lux-input sm-input" /></td>
                      <td><input type="number" v-model.number="g.default_max_bet" class="lux-input sm-input" /></td>
                      <td><button class="btn-gold sm-btn" @click="saveGameConfig(g)">저장</button></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- VIP 티어 기준 -->
          <div class="card">
            <div class="card-head">
              <div>
                <h3>VIP 티어 승급 기준 및 보너스</h3>
                <p class="card-sub">누적 베팅액 달성 시 자동 부여되는 등급과 일일 보너스 칩</p>
              </div>
            </div>
            <div class="table-wrap">
              <table class="lux-table">
                <thead>
                  <tr>
                    <th style="width: 90px">레벨</th>
                    <th>VIP 등급명</th>
                    <th class="num">최소 누적 베팅</th>
                    <th class="num">일일 보너스 칩</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="v in ops.vipTiers" :key="v.tier_level">
                    <td><span class="tier-lv">LV.{{ v.tier_level }}</span></td>
                    <td><strong class="gold-num">{{ v.tier_name }}</strong></td>
                    <td class="num mono">{{ formatNum(v.min_wagered) }} <span class="unit">CHIPS</span></td>
                    <td class="num mono txt-pos">+{{ formatNum(v.daily_bonus_chips) }} <span class="unit">CHIPS</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </main>

    <div class="floating-actions">
      <button
        v-if="activeTab === 'cctv' && viewMode === 'cctv'"
        class="floating-refresh-btn"
        :disabled="isCapturing"
        @click="refreshCctvThumbs"
      >
        {{ isCapturing ? '⏳ 갱신 중...' : '🔄 CCTV 갱신' }}
      </button>
      <button class="floating-exit-btn" @click="goBackToGame">← 게임으로 돌아가기</button>
    </div>
  </section>
</template>

<style scoped>
/* ===== 기본 셸 & 사이드바 ===== */
.admin-shell {
  display: flex;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: radial-gradient(circle at top right, #161b26 0%, #090b10 55%, #06070a 100%);
  color: #f4efe6;
  font-family: 'Pretendard', 'Malgun Gothic', -apple-system, sans-serif;
}

.left-edge-trigger {
  position: fixed;
  top: 0;
  left: 0;
  width: 16px;
  height: 100vh;
  z-index: 25;
}

.side-drawer {
  position: fixed;
  top: 0;
  left: 0;
  width: 226px;
  height: 100vh;
  background: rgba(14, 16, 22, 0.97);
  border-right: 1px solid rgba(212, 175, 55, 0.25);
  backdrop-filter: blur(12px);
  transform: translateX(-100%);
  opacity: 0;
  pointer-events: none;
  transition: transform 0.2s ease, opacity 0.2s ease;
  z-index: 40;
  display: flex;
  flex-direction: column;
  padding: 18px 12px;
}

.side-drawer.open {
  transform: translateX(0);
  opacity: 1;
  pointer-events: auto;
}

.drawer-brand {
  display: flex;
  flex-direction: column;
  padding: 6px 10px 16px;
  border-bottom: 1px solid rgba(212, 175, 55, 0.2);
  margin-bottom: 12px;
}

.brand-logo {
  font-size: 18px;
  font-weight: 900;
  letter-spacing: 2px;
  color: #f3cf8b;
}

.brand-sub {
  font-size: 10px;
  letter-spacing: 1.5px;
  color: #8c96a8;
  margin-top: 2px;
}

.side-nav {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.side-nav button {
  text-align: left;
  padding: 11px 13px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
  color: #d6d9e0;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

.side-nav button:hover {
  border-color: rgba(243, 207, 139, 0.45);
  background: rgba(243, 207, 139, 0.08);
  color: #fff;
}

.side-nav button.active {
  background: linear-gradient(135deg, #f3cf8b, #b6833c);
  border-color: #f3cf8b;
  color: #161108;
  font-weight: 800;
}

.side-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.1);
  margin: 8px 0;
}

.side-nav button.exit-game-btn {
  border-color: rgba(243, 207, 139, 0.55);
  background: rgba(243, 207, 139, 0.12);
  color: #f3cf8b;
  font-weight: 700;
}

/* ===== 메인 영역 & 헤더 ===== */
.main-area {
  flex: 1;
  height: 100vh;
  overflow-y: auto;
  padding: 26px 32px 92px;
}

.main-area.cctv-full {
  padding: 0;
  overflow: hidden;
}

.dashboard-wrap {
  max-width: 1480px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.dash-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(212, 175, 55, 0.22);
}

.dash-kicker {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 2px;
  color: #d4af37;
  margin-bottom: 4px;
}

.dash-title {
  margin: 0;
  font-size: 26px;
  font-weight: 800;
  color: #fff;
  letter-spacing: -0.3px;
}

.dash-desc {
  margin: 4px 0 0;
  font-size: 13px;
  color: #94a3b8;
}

.dash-header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.live-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 12px;
  border-radius: 999px;
  background: rgba(20, 83, 45, 0.35);
  border: 1px solid rgba(34, 197, 94, 0.5);
  color: #bbf7d0;
  font-size: 12px;
  font-weight: 700;
}

.live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #22c55e;
  box-shadow: 0 0 8px #22c55e;
}

.top-tab-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.top-tab-pill {
  padding: 8px 15px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.04);
  color: #cbd5e1;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

.top-tab-pill:hover {
  border-color: rgba(243, 207, 139, 0.5);
  color: #fff;
}

.top-tab-pill.active {
  background: linear-gradient(135deg, #f3cf8b, #b6833c);
  border-color: #f3cf8b;
  color: #161108;
  font-weight: 800;
}

.tab-content {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

/* ===== KPI 카드 ===== */
.kpi-grid {
  display: grid;
  gap: 14px;
}
.kpi-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.kpi-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }

.kpi-card {
  position: relative;
  padding: 20px 22px;
  border-radius: 14px;
  background: linear-gradient(160deg, rgba(24, 28, 38, 0.92), rgba(14, 17, 24, 0.95));
  border: 1px solid rgba(255, 255, 255, 0.09);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  overflow: hidden;
}

.kpi-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: #64748b;
}

.kpi-card.gold::before { background: linear-gradient(90deg, #f3cf8b, #b6833c); }
.kpi-card.profit::before { background: linear-gradient(90deg, #34d399, #059669); }
.kpi-card.profit.negative::before { background: linear-gradient(90deg, #fb7185, #e11d48); }
.kpi-card.sky::before { background: linear-gradient(90deg, #38bdf8, #0284c7); }

.kpi-label {
  display: block;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.4px;
  color: #94a3b8;
  margin-bottom: 10px;
}

.kpi-value {
  font-size: 32px;
  font-weight: 900;
  letter-spacing: -0.8px;
  color: #fff;
  line-height: 1.15;
}

.kpi-card.gold .kpi-value { color: #f8de9d; }
.kpi-card.profit .kpi-value { color: #4ade80; }
.kpi-card.profit.negative .kpi-value { color: #fb7185; }
.kpi-card.sky .kpi-value { color: #7dd3fc; }

.kpi-value.small-val {
  font-size: 23px;
  padding-top: 4px;
}

.kpi-value small {
  font-size: 13px;
  font-weight: 700;
  color: #94a3b8;
  margin-left: 4px;
}

.kpi-sub {
  margin-top: 8px;
  font-size: 12px;
  color: #94a3b8;
}

.kpi-sub strong {
  color: #f1f5f9;
}

/* ===== 카드 공통 ===== */
.card {
  background: rgba(17, 20, 28, 0.9);
  border: 1px solid rgba(212, 175, 55, 0.2);
  border-radius: 14px;
  padding: 20px 22px;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.32);
}

.card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.card-head h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  color: #f8e3a8;
}

.card-sub {
  margin: 3px 0 0;
  font-size: 12px;
  color: #8b95a7;
}

/* ===== 매출 차트 ===== */
.charts-grid {
  display: grid;
  grid-template-columns: 1.45fr 1fr;
  gap: 16px;
}

.chart-legend {
  display: flex;
  gap: 14px;
  font-size: 12px;
  color: #cbd5e1;
}

.chart-legend span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  display: inline-block;
}
.dot-bet { background: #f3cf8b; }
.dot-pay { background: #38bdf8; }
.dot-net { background: #34d399; }

.grouped-bar-chart {
  display: flex;
  justify-content: space-around;
  align-items: flex-end;
  gap: 20px;
  min-height: 250px;
  padding: 18px 12px 6px;
  border-radius: 10px;
  background: rgba(8, 10, 15, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.bar-group {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.bar-stage {
  width: 100%;
  max-width: 170px;
  height: 190px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 10px;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}

.bar-col {
  flex: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  gap: 5px;
}

.bar-val {
  font-size: 11px;
  font-weight: 700;
  color: #cbd5e1;
  white-space: nowrap;
}

.bar-fill {
  width: 100%;
  max-width: 34px;
  border-radius: 6px 6px 2px 2px;
  transition: height 0.35s ease;
}

.bar-bet { background: linear-gradient(180deg, #f8de9d, #b6833c); }
.bar-pay { background: linear-gradient(180deg, #7dd3fc, #0284c7); }
.bar-net { background: linear-gradient(180deg, #4ade80, #059669); }
.bar-loss { background: linear-gradient(180deg, #fb7185, #be123c); }

.bar-label {
  font-size: 13px;
  font-weight: 700;
  color: #f1f5f9;
  text-align: center;
}

/* 도넛 차트 */
.donut-layout {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  min-height: 250px;
  padding: 12px;
  border-radius: 10px;
  background: rgba(8, 10, 15, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.donut-svg-wrap {
  position: relative;
  width: 180px;
  height: 180px;
  flex-shrink: 0;
}

.donut-svg {
  width: 100%;
  height: 100%;
}

.donut-track {
  fill: transparent;
  stroke: rgba(255, 255, 255, 0.08);
  stroke-width: 20;
}

.donut-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.donut-center-label {
  font-size: 10px;
  letter-spacing: 1.5px;
  color: #94a3b8;
  font-weight: 700;
}

.donut-center strong {
  font-size: 18px;
  color: #f8de9d;
  margin-top: 2px;
}

.donut-legend-list {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.donut-legend-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 9px 11px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.legend-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.legend-swatch {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.legend-name {
  font-size: 13px;
  font-weight: 700;
  color: #e2e8f0;
}

.legend-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  font-size: 12px;
}

.legend-right strong { color: #f8de9d; }
.legend-right span { color: #94a3b8; font-size: 11px; }

/* 일별 추이 바 */
.daily-bar-row {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  height: 150px;
  padding: 12px 8px 4px;
}

.daily-col {
  flex: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
}

.daily-val { font-size: 11px; color: #cbd5e1; }
.daily-track {
  width: 100%;
  max-width: 44px;
  flex: 1;
  display: flex;
  align-items: flex-end;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 6px;
  overflow: hidden;
}
.daily-fill {
  width: 100%;
  background: linear-gradient(180deg, #f3cf8b, #a16b32);
  border-radius: 6px 6px 0 0;
}
.daily-date { font-size: 11px; color: #94a3b8; }

/* ===== 테이블 & 배지 ===== */
.table-wrap {
  overflow-x: auto;
}

.lux-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.lux-table thead th {
  padding: 11px 14px;
  text-align: left;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: #d4af37;
  background: rgba(212, 175, 55, 0.08);
  border-bottom: 1px solid rgba(212, 175, 55, 0.28);
  white-space: nowrap;
}

.lux-table tbody td {
  padding: 12px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  color: #e5e7eb;
  vertical-align: middle;
}

.lux-table tbody tr:hover {
  background: rgba(243, 207, 139, 0.04);
}

.lux-table th.num,
.lux-table td.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.mono { font-family: 'Consolas', 'Courier New', monospace; }
.muted-cell { color: #94a3b8; }
.gold-num { color: #f8de9d; }
.unit { font-size: 11px; color: #8c96a8; margin-left: 3px; }
.txt-pos { color: #4ade80; }
.txt-neg { color: #fb7185; }

.game-dot {
  display: inline-block;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  margin-right: 8px;
}

.share-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #cbd5e1;
}

.share-bar {
  flex: 1;
  height: 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
}

.share-fill {
  height: 100%;
  border-radius: 999px;
}

.pill {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}
.pill.sm { padding: 1px 7px; font-size: 10px; margin-left: 6px; }
.pill-green { background: rgba(34, 197, 94, 0.16); color: #4ade80; border: 1px solid rgba(34, 197, 94, 0.35); }
.pill-red { background: rgba(244, 63, 94, 0.16); color: #fb7185; border: 1px solid rgba(244, 63, 94, 0.35); }
.pill-amber { background: rgba(245, 158, 11, 0.16); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.35); }
.pill-sky { background: rgba(56, 189, 248, 0.16); color: #7dd3fc; border: 1px solid rgba(56, 189, 248, 0.35); }
.pill-purple { background: rgba(167, 139, 250, 0.16); color: #c4b5fd; border: 1px solid rgba(167, 139, 250, 0.35); }
.pill-gold { background: rgba(212, 175, 55, 0.18); color: #f8de9d; border: 1px solid rgba(212, 175, 55, 0.4); }
.pill-muted { background: rgba(148, 163, 184, 0.14); color: #cbd5e1; border: 1px solid rgba(148, 163, 184, 0.25); }

/* ===== 회원 / 인풋 / 버튼 ===== */
.toolbar-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.lux-input,
.lux-select {
  background: #0b0e14;
  border: 1px solid rgba(212, 175, 55, 0.32);
  border-radius: 8px;
  padding: 8px 12px;
  color: #f8fafc;
  font-size: 13px;
  outline: none;
  transition: border-color 0.15s ease;
}

.lux-input:focus,
.lux-select:focus {
  border-color: #f3cf8b;
  box-shadow: 0 0 0 2px rgba(243, 207, 139, 0.16);
}

.search-input { width: 280px; }
.sm-input { width: 105px; padding: 6px 9px; font-size: 12px; }
.flex-1 { flex: 1; min-width: 180px; }
.flex-2 { flex: 2; min-width: 240px; }

.seg-group {
  display: inline-flex;
  background: #0b0e14;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  padding: 3px;
  gap: 3px;
}

.seg-group button {
  border: none;
  background: transparent;
  color: #94a3b8;
  padding: 6px 11px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.seg-group button.active {
  background: rgba(243, 207, 139, 0.2);
  color: #f8de9d;
}

.btn-gold {
  padding: 8px 14px;
  border-radius: 8px;
  border: 1px solid #f3cf8b;
  background: linear-gradient(135deg, #f3cf8b, #b6833c);
  color: #161108;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
}

.btn-outline {
  padding: 8px 14px;
  border-radius: 8px;
  border: 1px solid rgba(243, 207, 139, 0.45);
  background: rgba(243, 207, 139, 0.08);
  color: #f8de9d;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}

.btn-ghost {
  padding: 6px 10px;
  border-radius: 7px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.04);
  color: #cbd5e1;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.btn-ghost:hover { border-color: #f3cf8b; color: #fff; }

.btn-danger {
  padding: 6px 11px;
  border-radius: 7px;
  border: 1px solid rgba(244, 63, 94, 0.5);
  background: rgba(244, 63, 94, 0.15);
  color: #fda4af;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.btn-success {
  padding: 6px 11px;
  border-radius: 7px;
  border: 1px solid rgba(34, 197, 94, 0.5);
  background: rgba(34, 197, 94, 0.15);
  color: #86efac;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.sm-btn { padding: 6px 10px; font-size: 12px; }

.user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user-avatar {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(243, 207, 139, 0.25), rgba(161, 107, 50, 0.35));
  border: 1px solid rgba(243, 207, 139, 0.45);
  color: #f8de9d;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 14px;
}

.user-nick { font-weight: 700; color: #f8fafc; display: flex; align-items: center; }
.user-email { font-size: 12px; color: #8c96a8; margin-top: 1px; }

.inline-adjust {
  display: flex;
  align-items: center;
  gap: 6px;
}

/* ===== 문의 & 운영 설정 ===== */
.inq-list { display: flex; flex-direction: column; gap: 12px; }
.inq-item {
  padding: 16px;
  border-radius: 12px;
  background: rgba(10, 12, 18, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.inq-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.inq-title-row { display: flex; align-items: center; gap: 8px; }
.inq-title-row h4 { margin: 0; font-size: 15px; color: #fff; }
.inq-author { font-size: 12px; color: #94a3b8; }
.inq-body { margin: 0; font-size: 13px; color: #d6d9e0; line-height: 1.5; }
.inq-existing-reply {
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(34, 197, 94, 0.08);
  border-left: 3px solid #22c55e;
}
.inq-existing-reply p { margin: 4px 0 0; font-size: 13px; color: #dcfce7; }
.reply-tag { font-size: 11px; font-weight: 800; color: #4ade80; }
.inq-reply-row { display: flex; gap: 8px; }

.notice-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.notice-preview {
  margin-top: 12px;
  padding: 11px 14px;
  border-radius: 10px;
  background: rgba(212, 175, 55, 0.08);
  border: 1px solid rgba(212, 175, 55, 0.3);
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}
.notice-preview.warning { background: rgba(245, 158, 11, 0.1); border-color: rgba(245, 158, 11, 0.4); }
.notice-preview.urgent { background: rgba(244, 63, 94, 0.12); border-color: rgba(244, 63, 94, 0.45); }

.ops-two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.tier-lv {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 6px;
  background: rgba(212, 175, 55, 0.16);
  border: 1px solid rgba(212, 175, 55, 0.4);
  color: #f8de9d;
  font-weight: 800;
  font-size: 12px;
}

/* 토글 스위치 */
.switch {
  position: relative;
  display: inline-block;
  width: 40px;
  height: 22px;
}
.switch input { opacity: 0; width: 0; height: 0; }
.slider {
  position: absolute;
  inset: 0;
  cursor: pointer;
  background: #334155;
  border-radius: 999px;
  transition: 0.2s;
}
.slider::before {
  content: '';
  position: absolute;
  height: 16px;
  width: 16px;
  left: 3px;
  bottom: 3px;
  background: #fff;
  border-radius: 50%;
  transition: 0.2s;
}
.switch input:checked + .slider { background: #d4af37; }
.switch input:checked + .slider::before { transform: translateX(18px); }

.empty-state {
  padding: 36px 16px;
  text-align: center;
  color: #64748b;
  font-size: 13px;
}

/* ===== CCTV 스타일 유지 ===== */
.cctv-full-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-template-rows: repeat(4, 1fr);
  width: 100%;
  height: 100%;
  gap: 2px;
  background: #050608;
}
.cctv-cell {
  position: relative;
  container-type: size;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #0b0e14;
  border: 1px solid #1e2633;
  cursor: pointer;
}
.cctv-cell.has-players {
  border-color: #22c55e;
  box-shadow: inset 0 0 0 1px rgba(34, 197, 94, 0.55);
}
.cctv-cell:hover { border-color: #f3cf8b; }
.cctv-shot {
  position: absolute;
  top: 50%;
  left: 50%;
  width: max(100cqw, calc(100cqh * 360 / 202));
  aspect-ratio: 360 / 202;
  transform: translate(-50%, -50%);
}
.cctv-shot img { width: 100%; height: 100%; display: block; }
.cctv-player-marker {
  position: absolute;
  transform: translate(-50%, -100%);
  max-width: 110px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: 2px 5px;
  border: 1px solid #4ade80;
  border-radius: 4px;
  background: #052e16;
  color: #dcfce7;
  font: 700 11px/1.25 sans-serif;
  pointer-events: none;
}
.cctv-player-marker::before { content: '● '; color: #4ade80; }
.cctv-wait {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: monospace;
  font-size: 13px;
  color: #64748b;
}
.cctv-top {
  position: absolute;
  top: 6px;
  left: 8px;
  right: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  font-family: monospace;
  font-size: 12px;
  color: #f8fafc;
  text-shadow: 0 1px 3px #000;
  pointer-events: none;
}
.top-right-badges { display: flex; align-items: center; gap: 6px; }
.live-user-badge {
  background: rgba(20, 83, 45, 0.9);
  border: 1px solid #22c55e;
  color: #bbf7d0;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rec { color: #ef4444; font-weight: 700; }
.cctv-bottom {
  position: absolute;
  bottom: 6px;
  left: 8px;
  right: 8px;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  font-family: monospace;
  pointer-events: none;
}
.cam-idx { font-size: 16px; font-weight: 800; color: #fff; text-shadow: 0 1px 3px #000; }
.cam-fl {
  font-size: 11px;
  color: #f3cf8b;
  background: rgba(0, 0, 0, 0.65);
  padding: 2px 5px;
  border-radius: 3px;
}
.single-cam-wrap { position: relative; width: 100%; height: 100%; }
.single-canvas { width: 100%; height: 100%; }
.single-top-bar {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 15;
  display: flex;
  align-items: center;
  gap: 10px;
}
.back-btn {
  padding: 8px 12px;
  border: 1px solid #f3cf8b;
  border-radius: 6px;
  background: rgba(20, 16, 13, 0.85);
  color: #f5ead4;
  cursor: pointer;
}
.single-live-chip {
  padding: 7px 12px;
  border-radius: 6px;
  background: rgba(20, 83, 45, 0.88);
  border: 1px solid #22c55e;
  color: #dcfce7;
  font-size: 13px;
  font-weight: 700;
}
.single-empty-chip {
  padding: 7px 12px;
  border-radius: 6px;
  background: rgba(15, 23, 42, 0.82);
  border: 1px solid #475569;
  color: #94a3b8;
  font-size: 13px;
}

/* ===== 플로팅 버튼 & 배너 ===== */
.floating-actions {
  position: fixed;
  right: 20px;
  bottom: 18px;
  z-index: 35;
  display: flex;
  gap: 8px;
}
.floating-refresh-btn {
  padding: 10px 14px;
  border: 1px solid #38bdf8;
  border-radius: 8px;
  background: rgba(12, 24, 36, 0.92);
  color: #7dd3fc;
  font-weight: 700;
  cursor: pointer;
}
.floating-refresh-btn:disabled { opacity: 0.6; cursor: default; }
.floating-exit-btn {
  padding: 10px 16px;
  border: 1px solid #f3cf8b;
  border-radius: 8px;
  background: rgba(16, 18, 24, 0.94);
  color: #f3cf8b;
  font-weight: 700;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.55);
  cursor: pointer;
}
.floating-exit-btn:hover {
  background: linear-gradient(135deg, #f3cf8b, #b6833c);
  color: #161108;
}

.banner.ok,
.banner.err {
  position: fixed;
  top: 16px;
  right: 22px;
  z-index: 50;
  margin: 0;
  padding: 10px 16px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 700;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
}
.banner.ok {
  background: rgba(16, 54, 38, 0.95);
  border: 1px solid rgba(52, 211, 153, 0.55);
  color: #bbf7d0;
}
.banner.err {
  background: rgba(68, 20, 26, 0.95);
  border: 1px solid rgba(251, 113, 133, 0.55);
  color: #fecdd3;
}

@media (max-width: 1180px) {
  .kpi-4, .charts-grid, .ops-two-col { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 820px) {
  .kpi-4, .kpi-3, .charts-grid, .ops-two-col { grid-template-columns: 1fr; }
}
</style>
