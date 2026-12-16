<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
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
import { useRouter } from 'vue-router';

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
  { id: 'CAM-06', code: 'CH 06', name: '1F 슬롯 아케이드', roomKey: 'slot', floor: 1, pos: [6.2, 4.6, 6.8], target: [0, 1.8, -0.5] },  { id: 'CAM-07', code: 'CH 07', name: '1F 바카라 전용실', roomKey: 'baccarat', floor: 1, pos: [6.8, 5.4, 6.8], target: [0, 1.2, -1.0] },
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

const activeTab = ref('cctv');
const viewMode = ref('cctv'); // 'cctv' | 'single'
const activeCam = ref(CCTV_CHANNELS[0]);
const cctvThumbs = ref({});
const isCapturing = ref(false);

const statusBanner = ref('');
const errorBanner = ref('');
const canvasHost = ref(null);

const users = ref([]);
const userKeyword = ref('');
const chipAdjustMap = ref({});
const sales = ref({ totals: {}, byGame: [], daily: [] });
const auditLogs = ref([]);
const chipTxs = ref([]);
const txTypeFilter = ref('');
const minTxAmount = ref(0);
const inquiries = ref([]);
const replyDrafts = ref({});
const ops = ref({ rooms: [], games: [], vipTiers: [], notice: {} });
const noticeForm = ref({ title: '', message: '', level: 'INFO' });

let scene, camera, renderer, orbit, roomContainerGroup;
let animFrameId = null;

const menuOpen = ref(false); // 평소에는 접힌(숨겨진) 상태로 시작
let closeMenuTimer = null;

const router = useRouter();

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
  if (isError) {
    errorBanner.value = msg;
    statusBanner.value = '';
  } else {
    statusBanner.value = msg;
    errorBanner.value = '';
  }
}

async function buildCasinoSpace(roomKey = 'lobby') {
  if (!scene || !roomContainerGroup) return;

  while (roomContainerGroup.children.length > 0) {
    const child = roomContainerGroup.children[0];
    roomContainerGroup.remove(child);
    disposeRoomGroup(child);
  }

  const roomDef = ADMIN_ROOMS[roomKey] || lobbyRoom;
  if (!roomDef) return;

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

  roomGroup.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  roomContainerGroup.add(roomGroup);
}

async function captureAllCctvFeeds() {
  if (!scene || !camera || !renderer || isCapturing.value) return;
  isCapturing.value = true;

  const prevPos = camera.position.clone();
  const prevTarget = orbit.target.clone();
  const prevFov = camera.fov;

  camera.fov = 62;
  camera.updateProjectionMatrix();

  const groupedByRoom = CCTV_CHANNELS.reduce((acc, cam) => {
    (acc[cam.roomKey] ||= []).push(cam);
    return acc;
  }, {});

  for (const [roomKey, cams] of Object.entries(groupedByRoom)) {
    await buildCasinoSpace(roomKey);
    await new Promise((resolve) => setTimeout(resolve, 120));

    for (const cam of cams) {
      camera.position.set(...cam.pos);
      camera.lookAt(...cam.target);
      renderer.render(scene, camera);
      cctvThumbs.value[cam.id] = renderer.domElement.toDataURL('image/jpeg', 0.85);
    }
  }

  camera.fov = prevFov;
  camera.updateProjectionMatrix();
  camera.position.copy(prevPos);
  orbit.target.copy(prevTarget);
  orbit.update();
  isCapturing.value = false;
}

async function openCameraSingle(cam) {
  activeCam.value = cam;
  viewMode.value = 'single';
  await nextTick();
  await initThree();
  await buildCasinoSpace(cam.roomKey);
  if (camera && orbit) {
    camera.fov = 58;
    camera.updateProjectionMatrix();
    camera.position.set(...cam.pos);
    orbit.target.set(...cam.target);
    orbit.update();
  }
}

async function backToGrid() {
  viewMode.value = 'cctv';
  await nextTick();
  await initThree();
  await captureAllCctvFeeds();
}

async function initThree() {
  if (!canvasHost.value) return;
  if (animFrameId) cancelAnimationFrame(animFrameId);
  if (renderer) {
    renderer.dispose();
  }

  const width = viewMode.value === 'cctv' ? 640 : (canvasHost.value.clientWidth || 1280);
  const height = viewMode.value === 'cctv' ? 360 : (canvasHost.value.clientHeight || 720);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0d12);

  camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 300);
  camera.position.set(12, 10, 12);

  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;

  orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.enabled = viewMode.value === 'single';

  scene.add(new THREE.HemisphereLight(0xfff5e4, 0x2d241c, 1.15));
  const dirLight = new THREE.DirectionalLight(0xffe7bd, 1.4);
  dirLight.position.set(18, 30, 14);
  dirLight.castShadow = true;
  scene.add(dirLight);

  roomContainerGroup = new THREE.Group();
  scene.add(roomContainerGroup);

  if (viewMode.value === 'single') {
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    canvasHost.value.innerHTML = '';
    canvasHost.value.appendChild(renderer.domElement);

    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      orbit.update();
      renderer.render(scene, camera);
    };
    animate();
  }
}

async function loadAllData() {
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

  if (salesRes.status === 'fulfilled') {
    sales.value = salesRes.value.data?.data || { totals: {}, byGame: [], daily: [] };
  } else {
    failedMessages.push(`매출 조회: ${salesRes.reason?.response?.data?.message || salesRes.reason?.message || '오류'}`);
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
}

async function toggleUserStatus(u) {
  const nextStatus = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
  await api.patch(`/admin/users/${u.user_id}/status`, { status: nextStatus });
  await loadAllData();
  notify(`${u.nickname} 계정 상태가 ${nextStatus}로 변경되었습니다.`);
}

async function applyChipAdjust(u) {
  const amount = Number(chipAdjustMap.value[u.user_id] || 0);
  await api.post(`/admin/users/${u.user_id}/chips`, { amount, memo: '관리자 수동 칩 조정' });
  chipAdjustMap.value[u.user_id] = 0;
  await loadAllData();
  notify(`${u.nickname} 칩이 ${amount}만큼 조정되었습니다.`);
}

async function replyInquiry(inq) {
  const text = replyDrafts.value[inq.inquiry_id] || '';
  await api.post(`/admin/inquiries/${inq.inquiry_id}/reply`, {
    adminReply: text,
    status: 'ANSWERED',
  });
  await loadAllData();
  notify('문의 답변이 등록되었습니다.');
}

async function changeRoomStatus(room, status) {
  await api.patch(`/admin/rooms/${room.room_id}/status`, { status });
  await loadAllData();
  notify(`방 #${room.room_id} 상태가 ${status}로 변경되었습니다.`);
}

async function saveGameConfig(game) {
  await api.patch(`/admin/games/${game.game_code}/config`, {
    isActive: game.is_active ? 1 : 0,
    defaultMinBet: game.default_min_bet,
    defaultMaxBet: game.default_max_bet,
  });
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
    viewMode.value = 'cctv';
    await nextTick();
    await initThree();
    await captureAllCctvFeeds();
  }
}

onMounted(async () => {
  await nextTick();
  await initThree();
  if (activeTab.value === 'cctv') {
    await captureAllCctvFeeds();
  }
  await loadAllData();
});

onBeforeUnmount(() => {
  if (animFrameId) cancelAnimationFrame(animFrameId);
  if (renderer) {
    renderer.dispose();
  }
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
    <nav class="side-nav">
      <button :class="{ active: activeTab === 'cctv' }" @click="switchTab('cctv'); menuOpen = false">CCTV</button>
      <button :class="{ active: activeTab === 'users' }" @click="switchTab('users'); menuOpen = false">회원 관리</button>
      <button :class="{ active: activeTab === 'sales' }" @click="switchTab('sales'); menuOpen = false">매출 관리</button>
      <button :class="{ active: activeTab === 'logs' }" @click="switchTab('logs'); menuOpen = false">로그 · 이상거래</button>
      <button :class="{ active: activeTab === 'inquiries' }" @click="switchTab('inquiries'); menuOpen = false">문의 관리</button>
      <button :class="{ active: activeTab === 'ops' }" @click="switchTab('ops'); menuOpen = false">방 · 게임 · 공지/VIP</button>
      <div class="side-divider"></div>
      <button class="exit-game-btn" @click="goBackToGame">← 게임으로 돌아가기</button>
    </nav>
  </aside>

    <main class="main-area" :class="{ 'cctv-full': activeTab === 'cctv' }">
      <p v-if="statusBanner" class="banner ok">{{ statusBanner }}</p>
      <p v-if="errorBanner" class="banner err">{{ errorBanner }}</p>

      <!-- 16채널 풀스크린 CCTV 뷰 -->
      <template v-if="activeTab === 'cctv'">
        <div v-if="viewMode === 'cctv'" class="cctv-full-grid">
          <div
            v-for="(cam, idx) in CCTV_CHANNELS"
            :key="cam.id"
            class="cctv-cell"
            @click="openCameraSingle(cam)"
          >
            <img v-if="cctvThumbs[cam.id]" :src="cctvThumbs[cam.id]" :alt="cam.name" />
            <div v-else class="cctv-wait">{{ cam.code }}</div>

            <div class="cctv-top">
              <span>{{ cam.code }} · {{ cam.name }}</span>
              <span class="rec">● REC</span>
            </div>
            <div class="cctv-bottom">
              <span class="cam-idx">{{ idx + 1 }}</span>
              <span class="cam-fl">{{ cam.floor }}F</span>
            </div>
          </div>
        </div>

        <div v-else class="single-cam-wrap">
          <button class="back-btn" @click="backToGrid">← 16CH ({{ activeCam.code }} · {{ activeCam.name }})</button>
          <div ref="canvasHost" class="single-canvas"></div>
        </div>
      </template>

      <!-- 기존 관리 탭들 -->
      <div v-if="activeTab === 'users'" class="panel">
        <input v-model="userKeyword" placeholder="이메일/닉네임 검색" />
        <table>
          <thead>
            <tr><th>ID</th><th>이메일</th><th>닉네임</th><th>상태</th><th>칩</th><th>수동 조정</th><th>상태 전환</th></tr>
          </thead>
          <tbody>
            <tr v-for="u in users.filter(x => !userKeyword || x.email?.includes(userKeyword) || x.nickname?.includes(userKeyword))" :key="u.user_id">
              <td>{{ u.user_id }}</td>
              <td>{{ u.email }}</td>
              <td>{{ u.nickname }}</td>
              <td>{{ u.status }}</td>
              <td>{{ u.chip_balance }}</td>
              <td>
                <input type="number" v-model.number="chipAdjustMap[u.user_id]" placeholder="+/- 칩" style="width:90px" />
                <button @click="applyChipAdjust(u)">반영</button>
              </td>
              <td><button @click="toggleUserStatus(u)">{{ u.status === 'ACTIVE' ? '정지' : '활성화' }}</button></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="activeTab === 'sales'" class="panel">
        <div class="kpi-row">
          <div>총 베팅: <strong>{{ sales.totals?.total_bet ?? 0 }}</strong></div>
          <div>총 지급: <strong>{{ sales.totals?.total_payout ?? 0 }}</strong></div>
          <div>하우스 순수익: <strong>{{ sales.totals?.house_net_profit ?? 0 }}</strong></div>
        </div>
        <table>
          <thead><tr><th>게임</th><th>총 베팅</th><th>총 지급</th><th>하우스 순수익</th></tr></thead>
          <tbody>
            <tr v-for="g in sales.byGame" :key="g.game_code">
              <td>{{ g.game_name }}</td>
              <td>{{ g.total_bet }}</td>
              <td>{{ g.total_payout }}</td>
              <td>{{ g.house_net_profit }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="activeTab === 'logs'" class="panel">
        <h3>관리자 감사 로그</h3>
        <table>
          <thead><tr><th>시간</th><th>관리자</th><th>액션</th><th>대상</th><th>상세</th></tr></thead>
          <tbody>
            <tr v-for="l in auditLogs" :key="l.log_id">
              <td>{{ l.created_at }}</td>
              <td>{{ l.admin_nickname }}</td>
              <td>{{ l.action_type }}</td>
              <td>{{ l.target_type }} #{{ l.target_id }}</td>
              <td>{{ l.detail }}</td>
            </tr>
          </tbody>
        </table>

        <h3>칩 거래 모니터링</h3>
        <div class="toolbar">
          <select v-model="txTypeFilter">
            <option value="">전체 유형</option>
            <option value="CHARGE">CHARGE</option>
            <option value="EXCHANGE">EXCHANGE</option>
            <option value="ADMIN_ADJUST">ADMIN_ADJUST</option>
          </select>
          <input type="number" v-model.number="minTxAmount" placeholder="최소 금액" />
          <button @click="filterChipTxs">조회</button>
        </div>
        <table>
          <thead><tr><th>ID</th><th>회원</th><th>유형</th><th>금액</th><th>메모</th></tr></thead>
          <tbody>
            <tr v-for="t in chipTxs" :key="t.tx_id">
              <td>{{ t.tx_id }}</td>
              <td>{{ t.nickname }}</td>
              <td>{{ t.tx_type }}</td>
              <td>{{ t.amount }}</td>
              <td>{{ t.memo }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="activeTab === 'inquiries'" class="panel">
        <div v-for="inq in inquiries" :key="inq.inquiry_id" class="inq-card">
          <div><strong>[{{ inq.status }}] {{ inq.title }}</strong> ({{ inq.user_nickname }})</div>
          <p>{{ inq.content }}</p>
          <input v-model="replyDrafts[inq.inquiry_id]" :placeholder="inq.admin_reply || '답변 입력'" />
          <button @click="replyInquiry(inq)">답변 저장</button>
        </div>
      </div>

      <div v-if="activeTab === 'ops'" class="panel">
        <h3>공지 설정</h3>
        <div class="toolbar">
          <input v-model="noticeForm.title" placeholder="공지 제목" />
          <input v-model="noticeForm.message" placeholder="공지 내용" />
          <button @click="saveNotice">공지 저장</button>
        </div>

        <h3>방 관리</h3>
        <table>
          <thead><tr><th>방 ID</th><th>제목</th><th>게임</th><th>상태</th><th>제어</th></tr></thead>
          <tbody>
            <tr v-for="r in ops.rooms" :key="r.room_id">
              <td>{{ r.room_id }}</td>
              <td>{{ r.room_title }}</td>
              <td>{{ r.game_name }}</td>
              <td>{{ r.status }}</td>
              <td><button @click="changeRoomStatus(r, r.status === 'CLOSED' ? 'OPEN' : 'CLOSED')">{{ r.status === 'CLOSED' ? '재오픈' : '강제 종료' }}</button></td>
            </tr>
          </tbody>
        </table>

        <h3>게임 한도/활성화</h3>
        <table>
          <thead><tr><th>게임</th><th>활성</th><th>최소 베팅</th><th>최대 베팅</th><th>저장</th></tr></thead>
          <tbody>
            <tr v-for="g in ops.games" :key="g.game_code">
              <td>{{ g.game_name }}</td>
              <td><input type="checkbox" :checked="!!g.is_active" @change="g.is_active = $event.target.checked ? 1 : 0" /></td>
              <td><input type="number" v-model.number="g.default_min_bet" /></td>
              <td><input type="number" v-model.number="g.default_max_bet" /></td>
              <td><button @click="saveGameConfig(g)">저장</button></td>
            </tr>
          </tbody>
        </table>

        <h3>VIP 티어 기준</h3>
        <table>
          <thead><tr><th>레벨</th><th>등급명</th><th>최소 누적 베팅</th><th>일일 보너스 칩</th></tr></thead>
          <tbody>
            <tr v-for="v in ops.vipTiers" :key="v.tier_level">
              <td>{{ v.tier_level }}</td>
              <td>{{ v.tier_name }}</td>
              <td>{{ v.min_wagered }}</td>
              <td>{{ v.daily_bonus_chips }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </main>
    <button class="floating-exit-btn" @click="goBackToGame">← 게임으로 돌아가기</button>
  </section>
</template>

<style scoped>
.side-divider {
  height: 1px;
  background: #3c2f22;
  margin: 6px 0;
}
.side-nav button.exit-game-btn {
  border-color: #f3cf8b;
  background: rgba(243, 207, 139, 0.14);
  color: #f3cf8b;
  font-weight: 700;
}
.floating-exit-btn {
  position: fixed;
  right: 20px;
  bottom: 18px;
  z-index: 35;
  padding: 10px 16px;
  border: 1px solid #f3cf8b;
  border-radius: 8px;
  background: rgba(20, 16, 13, 0.9);
  color: #f3cf8b;
  font-weight: 700;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5);
  cursor: pointer;
}
.floating-exit-btn:hover {
  background: linear-gradient(145deg, #f3cf8b, #a16b32);
  color: #24170c;
}
.admin-shell {
  display: flex;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: #07090d;
  color: #f5ead4;
}

.side-drawer {
  width: 210px;
  min-width: 210px;
  background: #14100d;
  border-right: 1px solid #3c2f22;
  display: flex;
  flex-direction: column;
  transition: width 0.2s ease, min-width 0.2s ease;
  z-index: 20;
}
.side-drawer.collapsed {
  width: 44px;
  min-width: 44px;
}

.drawer-top {
  display: flex;
  justify-content: flex-end;
  padding: 8px;
}
.drawer-toggle {
  padding: 6px 10px;
  border: 1px solid #7d5f35;
  border-radius: 6px;
  background: #221a14;
  color: #f5ead4;
  cursor: pointer;
}

.side-nav {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 10px;
}
.side-nav button {
  text-align: left;
  padding: 10px 12px;
  border: 1px solid #7d5f35;
  border-radius: 6px;
  background: #221a14;
  color: #f5ead4;
  cursor: pointer;
}
.side-nav button.active {
  background: linear-gradient(145deg, #f3cf8b, #a16b32);
  color: #24170c;
  font-weight: 700;
}

.main-area {
  flex: 1;
  height: 100vh;
  overflow-y: auto;
  padding: 18px;
}
.main-area.cctv-full {
  padding: 0;
  overflow: hidden;
}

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
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #0b0e14;
  border: 1px solid #1e2633;
  cursor: pointer;
}
.cctv-cell:hover {
  border-color: #f3cf8b;
}
.cctv-cell img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.cctv-wait {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: monospace;
  color: #64748b;
}
.cctv-top {
  position: absolute;
  top: 6px;
  left: 8px;
  right: 8px;
  display: flex;
  justify-content: space-between;
  font-family: monospace;
  font-size: 12px;
  color: #f8fafc;
  text-shadow: 0 1px 3px #000;
  pointer-events: none;
}
.rec {
  color: #ef4444;
  font-weight: 700;
}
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
.cam-idx {
  font-size: 16px;
  font-weight: 800;
  color: #fff;
  text-shadow: 0 1px 3px #000;
}
.cam-fl {
  font-size: 11px;
  color: #f3cf8b;
  background: rgba(0, 0, 0, 0.65);
  padding: 2px 5px;
  border-radius: 3px;
}

.single-cam-wrap {
  position: relative;
  width: 100%;
  height: 100%;
}
.single-canvas {
  width: 100%;
  height: 100%;
}
.back-btn {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 15;
  padding: 8px 12px;
  border: 1px solid #f3cf8b;
  border-radius: 6px;
  background: rgba(20, 16, 13, 0.85);
  color: #f5ead4;
  cursor: pointer;
}

.panel {
  padding: 16px;
  background: #1c1611;
  border: 1px solid #6e5535;
  border-radius: 10px;
}
.toolbar, .kpi-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
  align-items: center;
}
button {
  padding: 8px 12px;
  border: 1px solid #7d5f35;
  border-radius: 6px;
  background: #221a14;
  color: #f5ead4;
  cursor: pointer;
}
table {
  width: 100%;
  border-collapse: collapse;
  margin: 10px 0 18px;
}
th, td {
  border: 1px solid #3c2f22;
  padding: 8px;
  text-align: left;
}
.inq-card {
  padding: 10px;
  margin-bottom: 10px;
  border: 1px solid #3c2f22;
  border-radius: 8px;
}
.banner.ok {
  position: fixed;
  top: 10px;
  right: 12px;
  z-index: 30;
  background: rgba(16, 42, 32, 0.9);
  padding: 6px 10px;
  border-radius: 6px;
  color: #a7f3d0;
}
.banner.err {
  position: fixed;
  top: 10px;
  right: 12px;
  z-index: 30;
  background: rgba(60, 18, 18, 0.92);
  padding: 6px 10px;
  border-radius: 6px;
  color: #ffb1a4;
}
.left-edge-trigger {
  position: fixed;
  top: 0;
  left: 0;
  width: 16px;
  height: 100vh;
  z-index: 25;
  background: transparent;
}

.side-drawer {
  position: fixed;
  top: 0;
  left: 0;
  width: 210px;
  height: 100vh;
  background: rgba(20, 16, 13, 0.96);
  border-right: 1px solid #3c2f22;
  transform: translateX(-100%);
  opacity: 0;
  pointer-events: none;
  transition: transform 0.2s ease, opacity 0.2s ease;
  z-index: 30;
  display: flex;
  flex-direction: column;
  padding-top: 16px;
}

.side-drawer.open {
  transform: translateX(0);
  opacity: 1;
  pointer-events: auto;
}
</style>