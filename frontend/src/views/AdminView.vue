<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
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

const activeTab = ref('layout');
const statusBanner = ref('');
const errorBanner = ref('');

const canvasHost = ref(null);
const floorFilter = ref('ALL');
const hideCeiling = ref(true);
const snapToGrid = ref(true);
const DEFAULT_ZONES = [
  { zone_id: 1, zone_code: 'F1_MAIN_HALL', zone_name: '1F 메인 홀', floor_level: 1, focus_x: 0, focus_y: 0, focus_z: 0, camera_distance: 18 },
  { zone_id: 2, zone_code: 'F1_SLOT_ALLEY', zone_name: '1F 슬롯 존', floor_level: 1, focus_x: -7, focus_y: 0, focus_z: 4, camera_distance: 12 },
  { zone_id: 3, zone_code: 'F1_EXCHANGE', zone_name: '1F 환전/라운지', floor_level: 1, focus_x: 7, focus_y: 0, focus_z: -4, camera_distance: 12 },
  { zone_id: 4, zone_code: 'F2_VIP_LOUNGE', zone_name: '2F VIP 라운지', floor_level: 2, focus_x: 0, focus_y: 5, focus_z: 0, camera_distance: 14 },
  { zone_id: 5, zone_code: 'F2_POKER_ROOM', zone_name: '2F 프라이빗 포커룸', floor_level: 2, focus_x: 6, focus_y: 5, focus_z: 4, camera_distance: 11 },
];
const zones = ref([...DEFAULT_ZONES]);
const placements = ref([]);
const selectedPlacementId = ref(null);
const selectedZoneId = ref(null);
const newGlbUrl = ref('/models/casino/table_baccarat.glb');
const newObjectName = ref('새 테이블');
const newObjectType = ref('TABLE');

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

let scene, camera, renderer, orbit, transformControl, raycaster, pointer;
let buildingRoot, roomContainerGroup, objectsGroup, floor1Group, floor2Group, ceilingMeshes = [];
const placementIdToMesh = new Map();
let animFrameId = null;

const selectedPlacement = computed(() =>
  placements.value.find((p) => p.placement_id === selectedPlacementId.value) || null
);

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
  ceilingMeshes = [];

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
      const n = (child.name || '').toLowerCase();
      if (n.includes('ceiling') || n.includes('roof')) {
        ceilingMeshes.push(child);
        child.visible = !hideCeiling.value;
      }
    }
  });

  roomContainerGroup.add(roomGroup);
}

async function loadAllData() {
  const results = await Promise.allSettled([
    api.get('/admin/layout'),
    api.get('/admin/users'),
    api.get('/admin/sales/summary'),
    api.get('/admin/logs'),
    api.get('/admin/chip-transactions'),
    api.get('/admin/inquiries'),
    api.get('/admin/operations/overview'),
  ]);

  const [layoutRes, usersRes, salesRes, logsRes, txRes, inqRes, opsRes] = results;
  const failedMessages = [];

  if (layoutRes.status === 'fulfilled') {
    const apiZones = layoutRes.value.data?.data?.zones;
    zones.value = Array.isArray(apiZones) && apiZones.length > 0 ? apiZones : [...DEFAULT_ZONES];
    placements.value = layoutRes.value.data?.data?.placements || [];
  } else {
    zones.value = [...DEFAULT_ZONES];
    failedMessages.push(`배치 조회: ${layoutRes.reason?.response?.data?.message || layoutRes.reason?.message || '오류'}`);
  }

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

  rebuildPlacementMeshes();
}

async function initThree() {
  if (!canvasHost.value) return;
  if (animFrameId) cancelAnimationFrame(animFrameId);
  if (renderer) {
    renderer.domElement?.removeEventListener('pointerdown', onCanvasClick);
    renderer.dispose();
  }

  const width = canvasHost.value.clientWidth || 860;
  const height = canvasHost.value.clientHeight || 520;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x14100d);

  camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 300);
  camera.position.set(22, 22, 22);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  canvasHost.value.innerHTML = '';
  canvasHost.value.appendChild(renderer.domElement);

  orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.target.set(0, 2, 0);

  scene.add(new THREE.HemisphereLight(0xfff5e4, 0x2d241c, 1.1));

  const dirLight = new THREE.DirectionalLight(0xffe7bd, 1.4);
  dirLight.position.set(18, 30, 14);
  dirLight.castShadow = true;
  scene.add(dirLight);

  scene.add(new THREE.GridHelper(40, 40, 0x8f6f3e, 0x2c241d));

  floor1Group = new THREE.Group();
  floor2Group = new THREE.Group();
  roomContainerGroup = new THREE.Group();
  objectsGroup = new THREE.Group();
  scene.add(floor1Group, floor2Group, roomContainerGroup, objectsGroup);

  await buildCasinoSpace('lobby');

  const loader = new GLTFLoader();
  loader.load(
    '/models/casino/building_2f.glb',
    (gltf) => {
      buildingRoot = gltf.scene;
      ceilingMeshes = [];
      buildingRoot.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          const n = (child.name || '').toLowerCase();
          if (n.includes('ceiling') || n.includes('roof')) {
            ceilingMeshes.push(child);
            child.visible = !hideCeiling.value;
          }
        }
      });
      scene.add(buildingRoot);
    },
    undefined,
    () => {}
  );

  transformControl = new TransformControls(camera, renderer.domElement);
  if (transformControl instanceof THREE.Object3D) {
    transformControl.setSpace('world');
    transformControl.addEventListener('dragging-changed', (event) => {
      orbit.enabled = !event.value;
    });
    transformControl.addEventListener('objectChange', () => {
      const obj = transformControl.object;
      if (!obj) return;
      const pid = obj.userData.placementId;
      const target = placements.value.find((p) => p.placement_id === pid);
      if (!target) return;
      if (snapToGrid.value) {
        obj.position.x = Math.round(obj.position.x * 2) / 2;
        obj.position.z = Math.round(obj.position.z * 2) / 2;
        obj.rotation.y = Math.round(obj.rotation.y / (Math.PI / 12)) * (Math.PI / 12);
      }
      target.pos_x = Number(obj.position.x.toFixed(3));
      target.pos_y = Number(obj.position.y.toFixed(3));
      target.pos_z = Number(obj.position.z.toFixed(3));
      target.rot_y = Number(((obj.rotation.y * 180) / Math.PI).toFixed(1));
    });
    scene.add(transformControl);
  }

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();
  renderer.domElement.addEventListener('pointerdown', onCanvasClick);

  const animate = () => {
    animFrameId = requestAnimationFrame(animate);
    orbit.update();
    renderer.render(scene, camera);
  };
  animate();
}

async function focusZone(zone) {
  selectedZoneId.value = zone.zone_id;
  floorFilter.value = String(zone.floor_level || 1);

  const code = String(zone.zone_code || '').toUpperCase();
  if (code.includes('VIP') && Number(zone.floor_level) === 2) {
    await buildCasinoSpace('vipLounge');
  } else if (code.includes('POOL')) {
    await buildCasinoSpace('vipPool');
  } else if (code.includes('SLOT')) {
    await buildCasinoSpace('slot');
  } else if (code.includes('POKER')) {
    await buildCasinoSpace('poker');
  } else if (code.includes('ENTRANCE')) {
    await buildCasinoSpace('entrance');
  } else {
    await buildCasinoSpace('lobby');
  }

  applyFloorAndCeiling();
  if (!camera || !orbit) return;

  const tx = Number(zone.focus_x || 0);
  const ty = Number(zone.focus_y || 0);
  const tz = Number(zone.focus_z || 0);
  const dist = Number(zone.camera_distance || 12);

  orbit.target.set(tx, ty, tz);
  camera.position.set(tx + dist * 0.55, ty + dist * 0.75, tz + dist * 0.55);
  orbit.update();
}

function onCanvasClick(event) {
  if (!renderer || !camera) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(objectsGroup.children, true);
  if (hits.length > 0) {
    let cur = hits[0].object;
    while (cur && cur.userData.placementId == null && cur.parent) {
      cur = cur.parent;
    }
    if (cur && cur.userData.placementId != null) {
      selectPlacement(cur.userData.placementId);
    }
  }
}

function selectPlacement(placementId) {
  selectedPlacementId.value = placementId;
  const mesh = placementIdToMesh.get(placementId);
  if (mesh instanceof THREE.Object3D && transformControl && typeof transformControl.attach === 'function') {
    transformControl.setMode('translate');
    transformControl.attach(mesh);
  }
}

function rebuildPlacementMeshes() {
  if (!objectsGroup) return;
  while (objectsGroup.children.length > 0) {
    objectsGroup.remove(objectsGroup.children[0]);
  }
  placementIdToMesh.clear();
  if (transformControl && typeof transformControl.detach === 'function') {
    transformControl.detach();
  }

  const loader = new GLTFLoader();
  placements.value.forEach((p) => {
    const floorMatch =
      floorFilter.value === 'ALL' || String(p.floor_level || 1) === String(floorFilter.value);

    const placeholder = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.0, 1.2),
      new THREE.MeshStandardMaterial({ color: p.floor_level === 2 ? 0xd9a752 : 0x4b89dc })
    );
    placeholder.position.set(Number(p.pos_x || 0), Number(p.pos_y || 0), Number(p.pos_z || 0));
    placeholder.rotation.y = ((Number(p.rot_y || 0)) * Math.PI) / 180;
    placeholder.scale.set(Number(p.scale_x || 1), Number(p.scale_y || 1), Number(p.scale_z || 1));
    placeholder.visible = floorMatch;
    placeholder.userData.placementId = p.placement_id;
    objectsGroup.add(placeholder);
    placementIdToMesh.set(p.placement_id, placeholder);

    if (p.glb_url) {
      loader.load(
        p.glb_url,
        (gltf) => {
          const model = gltf.scene;
          model.position.copy(placeholder.position);
          model.rotation.copy(placeholder.rotation);
          model.scale.copy(placeholder.scale);
          model.visible = floorMatch;
          model.userData.placementId = p.placement_id;
          objectsGroup.remove(placeholder);
          objectsGroup.add(model);
          placementIdToMesh.set(p.placement_id, model);
          if (selectedPlacementId.value === p.placement_id && transformControl && typeof transformControl.attach === 'function') {
            transformControl.attach(model);
          }
        },
        undefined,
        () => {}
      );
    }
  });
}

function applyFloorAndCeiling() {
  if (floor1Group) floor1Group.visible = floorFilter.value === 'ALL' || floorFilter.value === '1';
  if (floor2Group) floor2Group.visible = floorFilter.value === 'ALL' || floorFilter.value === '2';
  ceilingMeshes.forEach((m) => {
    m.visible = !hideCeiling.value;
  });
  rebuildPlacementMeshes();
}

function resetFullView() {
  selectedZoneId.value = null;
  floorFilter.value = 'ALL';
  applyFloorAndCeiling();
  if (camera && orbit) {
    orbit.target.set(0, 2, 0);
    camera.position.set(22, 22, 22);
    orbit.update();
  }
}

async function addPlacement() {
  const targetZone = zones.value.find((z) => z.zone_id === selectedZoneId.value) || zones.value[0];
  if (!targetZone) return;
  await api.post('/admin/layout/placements', {
    zoneId: targetZone.zone_id,
    roomId: null,
    objectName: newObjectName.value,
    objectType: newObjectType.value,
    glbUrl: newGlbUrl.value,
    posX: Number(targetZone.focus_x || 0),
    posY: Number(targetZone.focus_y || 0),
    posZ: Number(targetZone.focus_z || 0),
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
  });
  await loadAllData();
  notify('3D 오브젝트가 추가되었습니다.');
}

async function saveAllPlacements() {
  const list = placements.value.map((p) => ({
    placementId: p.placement_id,
    zoneId: p.zone_id,
    roomId: p.room_id || null,
    posX: Number(p.pos_x || 0),
    posY: Number(p.pos_y || 0),
    posZ: Number(p.pos_z || 0),
    rotX: Number(p.rot_x || 0),
    rotY: Number(p.rot_y || 0),
    rotZ: Number(p.rot_z || 0),
    scaleX: Number(p.scale_x || 1),
    scaleY: Number(p.scale_y || 1),
    scaleZ: Number(p.scale_z || 1),
  }));
  await api.put('/admin/layout/placements', list);
  notify('전체 3D 배치가 DB에 저장되었습니다.');
}

async function removeSelectedPlacement() {
  if (!selectedPlacementId.value) return;
  await api.delete(`/admin/layout/placements/${selectedPlacementId.value}`);
  selectedPlacementId.value = null;
  await loadAllData();
  notify('오브젝트가 삭제되었습니다.');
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

onMounted(async () => {
  if (activeTab.value === 'layout') {
    await nextTick();
    initThree();
  }
  await loadAllData();
});

async function switchTab(tab) {
  activeTab.value = tab;
  if (tab === 'layout') {
    await nextTick();
    initThree();
    rebuildPlacementMeshes();
  }
}

onBeforeUnmount(() => {
  if (animFrameId) cancelAnimationFrame(animFrameId);
  if (renderer) {
    renderer.domElement?.removeEventListener('pointerdown', onCanvasClick);
    renderer.dispose();
  }
});
</script>

<template>
  <section class="admin-shell">
    <header class="admin-header">
      <h1>ADMIN CONSOLE</h1>
      <nav class="admin-tabs">
        <button :class="{ active: activeTab === 'layout' }" @click="switchTab('layout')">2F 천장뷰 3D 배치</button>
        <button :class="{ active: activeTab === 'users' }" @click="switchTab('users')">회원 관리</button>
        <button :class="{ active: activeTab === 'sales' }" @click="switchTab('sales')">매출 관리</button>
        <button :class="{ active: activeTab === 'logs' }" @click="switchTab('logs')">로그 · 이상거래</button>
        <button :class="{ active: activeTab === 'inquiries' }" @click="switchTab('inquiries')">문의 관리</button>
        <button :class="{ active: activeTab === 'ops' }" @click="switchTab('ops')">방 · 게임 · 공지/VIP</button>
      </nav>
    </header>

    <p v-if="statusBanner" class="banner ok">{{ statusBanner }}</p>
    <p v-if="errorBanner" class="banner err">{{ errorBanner }}</p>

    <div v-if="activeTab === 'layout'" class="layout-grid">
      <div class="viewer-col">
        <div class="toolbar">
          <button @click="resetFullView">전체 2F 보기</button>
          <button @click="floorFilter = '1'; applyFloorAndCeiling()">1층만</button>
          <button @click="floorFilter = '2'; applyFloorAndCeiling()">2층만</button>
          <button @click="hideCeiling = !hideCeiling; applyFloorAndCeiling()">
            {{ hideCeiling ? '천장 보이기' : '천장 숨기기(오픈)' }}
          </button>
          <label><input type="checkbox" v-model="snapToGrid" /> 스냅 정렬</label>
          <button class="primary" @click="saveAllPlacements">배치 저장</button>
        </div>

        <div class="zone-chips">
          <button
            v-for="z in zones"
            :key="z.zone_id"
            :class="{ selected: selectedZoneId === z.zone_id }"
            @click="focusZone(z)"
          >
            {{ z.zone_name }} (확대)
          </button>
        </div>

        <div ref="canvasHost" class="canvas-box"></div>
      </div>

      <aside class="inspector-col">
        <h3>GLB 오브젝트 추가</h3>
        <input v-model="newObjectName" placeholder="오브젝트 이름" />
        <input v-model="newGlbUrl" placeholder="/models/casino/xxx.glb" />
        <select v-model="newObjectType">
          <option value="TABLE">TABLE</option>
          <option value="SLOT_MACHINE">SLOT_MACHINE</option>
          <option value="STRUCTURE">STRUCTURE</option>
          <option value="DECOR">DECOR</option>
        </select>
        <button @click="addPlacement">+ 배치 추가</button>

        <hr />

        <h3>선택 오브젝트 속성</h3>
        <div v-if="selectedPlacement" class="prop-form">
          <div><strong>{{ selectedPlacement.object_name }}</strong></div>
          <label>구역
            <select v-model="selectedPlacement.zone_id">
              <option v-for="z in zones" :key="z.zone_id" :value="z.zone_id">{{ z.zone_name }}</option>
            </select>
          </label>
          <label>X <input type="number" step="0.5" v-model.number="selectedPlacement.pos_x" /></label>
          <label>Y <input type="number" step="0.5" v-model.number="selectedPlacement.pos_y" /></label>
          <label>Z <input type="number" step="0.5" v-model.number="selectedPlacement.pos_z" /></label>
          <label>회전(Y°) <input type="number" step="15" v-model.number="selectedPlacement.rot_y" /></label>
          <button class="danger" @click="removeSelectedPlacement">삭제</button>
        </div>
        <p v-else>3D 뷰에서 오브젝트를 클릭해 선택하세요.</p>
      </aside>
    </div>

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
  </section>
</template>

<style scoped>
.admin-shell { min-height: 100vh; padding: 24px; background: #14100d; color: #f5ead4; }
.admin-header { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.admin-tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.admin-tabs button, button { padding: 8px 12px; border: 1px solid #7d5f35; border-radius: 6px; background: #221a14; color: #f5ead4; cursor: pointer; }
.admin-tabs button.active, button.primary, button.selected { background: linear-gradient(145deg, #f3cf8b, #a16b32); color: #24170c; font-weight: 700; }
button.danger { background: #5a1f1b; border-color: #a44139; }
.layout-grid { display: grid; grid-template-columns: 1fr 300px; gap: 16px; align-items: start; }
.toolbar, .zone-chips, .kpi-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; align-items: center; }
.canvas-box { width: 100%; height: 520px; border: 1px solid #6e5535; border-radius: 10px; overflow: hidden; background: #14100d; }
.inspector-col, .panel { padding: 14px; background: #1c1611; border: 1px solid #6e5535; border-radius: 10px; }
.prop-form { display: grid; gap: 8px; }
table { width: 100%; border-collapse: collapse; margin: 10px 0 18px; }
th, td { border: 1px solid #3c2f22; padding: 8px; text-align: left; }
.inq-card { padding: 10px; margin-bottom: 10px; border: 1px solid #3c2f22; border-radius: 8px; }
.banner.ok { color: #a7f3d0; }
.banner.err { color: #ffb1a4; }
</style>