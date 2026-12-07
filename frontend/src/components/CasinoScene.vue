<template>
  <div ref="containerRef" class="casino-container">
    <div v-if="loadingProgress < 100" class="loading-overlay">
      카지노 에셋 로딩 중... {{ loadingProgress }}%
    </div>
    <div class="hud-guide">
      화면 클릭: 시점 고정 | WASD: 이동 | Space: 점프 | ESC: 마우스 해제
    </div>
    <div class="crosshair"></div>
  </div>

  <div v-if="seatedZone && !isGameModalOpen" class="interact-prompt seated">
    <span class="key-badge">E</span>
    <span>{{ seatedZone.name }} 착석 중 · 일어서기 (E / Space)</span>
    <button type="button" class="open-btn" @click.stop="standUpFromSeat">
      일어서기
    </button>
  </div>

  <div v-else-if="nearbyZone && !isGameModalOpen" class="interact-prompt">
    <span class="key-badge">E</span>
    <span>{{ nearbyZone.name }} {{ nearbyZone.type === 'seat' ? '앉기' : '입장' }}</span>
    <button type="button" class="open-btn" @click.stop="handleInteract(nearbyZone)">
      {{ nearbyZone.type === 'seat' ? '앉기' : '열기' }}
    </button>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const emit = defineEmits(['open-game']);

const containerRef = ref(null);
const loadingProgress = ref(0);
const nearbyZone = ref(null);
const seatedZone = ref(null);
const isGameModalOpen = ref(false);

// targetHeight: 모델의 실제 높이를 미터(m) 단위로 자동 정규화 (크기 폭발 방지)
// snapBottomY / snapTopY: 모델의 바닥면 또는 천장면을 해당 y 높이에 정확히 밀착
const MODEL_CONFIGS = [
  // 1F 메인 테이블 3종 (중심점 자동 정렬 + 충분한 간격 확보)
  { file: 'roulette_table.glb', pos: [-6.5, 0, 2.0], rotY: 0.25, targetHeight: 1.05, snapBottomY: 0 },
  { file: 'poker_table.glb', pos: [0, 0, -2.5], rotY: 0, targetHeight: 0.85, snapBottomY: 0 },
  { file: 'blackjack_table.glb', pos: [6.5, 0, 2.0], rotY: -0.25, targetHeight: 0.95, snapBottomY: 0 },

  // 1F 카지노 칩 (테이블 3곳 위)
  { file: 'casino_chips_free_model.glb', pos: [-6.5, 0.88, 2.0], rotY: 0.4, targetHeight: 0.14, snapBottomY: 0.88 },
  { file: 'casino_chips_free_model.glb', pos: [0, 0.85, -2.5], rotY: 1.2, targetHeight: 0.14, snapBottomY: 0.85 },
  { file: 'casino_chips_free_model.glb', pos: [6.5, 0.95, 2.0], rotY: 2.1, targetHeight: 0.14, snapBottomY: 0.95 },

  // 1F 양쪽 벽면 슬롯머신 (벽에서 여유 있게 띄워 잘림 방지)
  { file: 'slot-machine.glb', pos: [-11.5, 0, 2.0], rotY: Math.PI / 2, targetHeight: 2.1, snapBottomY: 0 },
  { file: 'slot-machine.glb', pos: [-11.5, 0, 5.8], rotY: Math.PI / 2, targetHeight: 2.1, snapBottomY: 0 },
  { file: 'slot-machine.glb', pos: [11.5, 0, 2.0], rotY: -Math.PI / 2, targetHeight: 2.1, snapBottomY: 0 },
  { file: 'slot-machine.glb', pos: [11.5, 0, 5.8], rotY: -Math.PI / 2, targetHeight: 2.1, snapBottomY: 0 },

  // 1F 포커 테이블(0, 0, -2.5) 주변 의자 4개
  { file: 'chair__futuristic_chair.glb', pos: [-1.8, 0, -2.5], rotY: Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [1.8, 0, -2.5], rotY: Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [0, 0, -1.0], rotY: Math.PI, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [0, 0, -4.0], rotY: 0, targetHeight: 0.9, snapBottomY: 0 },

  // 1F 블랙잭 테이블(6.5, 0, 2.0) 앞쪽 플레이어 의자 3개
  { file: 'chair__futuristic_chair.glb', pos: [5.3, 0, 3.3], rotY: 2.5, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [6.5, 0, 3.6], rotY: Math.PI, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [7.7, 0, 3.3], rotY: -2.5, targetHeight: 0.9, snapBottomY: 0 },

  // 1F 로비 대기석 & 웨이터
  { file: 'waiting_chair.glb', pos: [-4.5, 0, 8.5], rotY: Math.PI, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'waiting_chair.glb', pos: [4.5, 0, 8.5], rotY: Math.PI, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'waiter.glb', pos: [2.8, 0, 3.2], rotY: -0.5, targetHeight: 1.75, snapBottomY: 0 },
  { file: 'waitress_with_notepad.glb', pos: [-3.2, 0, 3.0], rotY: 0.5, targetHeight: 1.7, snapBottomY: 0 },

  // 1F 룰렛 테이블(-6.5, 0, 2.0 / rotY: 0.25) 앞 의자 3개
  { file: 'chair__futuristic_chair.glb', pos: [-7.2, 0, 3.7], rotY: Math.PI + 0.25, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [-6.1, 0, 3.45], rotY: Math.PI + 0.25, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [-5.0, 0, 3.2], rotY: Math.PI + 0.25, targetHeight: 0.9, snapBottomY: 0 },

  // 1F 왼쪽 슬롯머신 앞 의자 4개 (왼쪽 벽 -X 방향을 바라봄)
  { file: 'chair__futuristic_chair.glb', pos: [-10.0, 0, 1.4], rotY: -Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [-10.0, 0, 2.6], rotY: -Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [-10.0, 0, 5.2], rotY: -Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [-10.0, 0, 6.4], rotY: -Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },

  // 1F 오른쪽 슬롯머신 앞 의자 4개 (오른쪽 벽 +X 방향을 바라봄)
  { file: 'chair__futuristic_chair.glb', pos: [10.0, 0, 1.4], rotY: Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [10.0, 0, 2.6], rotY: Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [10.0, 0, 5.2], rotY: Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  { file: 'chair__futuristic_chair.glb', pos: [10.0, 0, 6.4], rotY: Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },

  // 천장 중앙 대형 샹들리에 (높이 2.2m로 자동 정규화하여 천장 y: 9.5에 부착)
  { file: 'antique_chandelier.glb', pos: [0, 9.5, -1.5], rotY: 0, targetHeight: 2.2, snapTopY: 9.5 },

  // 2F VIP 라운지 (확장 구역: y: 4.5, z: -7 ~ -18)
  { file: 'chesterfield_lounge_set.glb', pos: [0, 4.5, -12.5], rotY: 0, targetHeight: 1.0, snapBottomY: 4.5 },
  { file: 'basket_swing_chair.glb', pos: [-7.5, 4.5, -11.5], rotY: 0.4, targetHeight: 1.9, snapBottomY: 4.5 },
  { file: 'basket_swing_chair.glb', pos: [7.5, 4.5, -11.5], rotY: -0.4, targetHeight: 1.9, snapBottomY: 4.5 },
  { file: 'waiter.glb', pos: [4.2, 4.5, -13.5], rotY: -0.6, targetHeight: 1.75, snapBottomY: 4.5 },
  { file: 'leather_couch.glb', pos: [-4.5, 4.5, -16.2], rotY: 0, targetHeight: 0.9, snapBottomY: 4.5 },
  { file: 'leather_couch.glb', pos: [4.5, 4.5, -16.2], rotY: 0, targetHeight: 0.9, snapBottomY: 4.5 },
  { file: 'waitress_with_notepad.glb', pos: [-3.8, 4.5, -13.0], rotY: 0.7, targetHeight: 1.7, snapBottomY: 4.5 },
];

// 테이블/머신별 게임 진입 좌표
const INTERACTABLE_ZONES = [
  { id: 'roulette', name: '룰렛 테이블', pos: [-6.5, 0, 2.0], radius: 3.6 },
  { id: 'poker', name: '포커 테이블', pos: [0, 0, -2.5], radius: 3.6 },
  { id: 'blackjack', name: '블랙잭 테이블', pos: [6.5, 0, 2.0], radius: 3.6 },
  { id: 'slot-left-1', name: '슬롯머신', pos: [-11.5, 0, 2.0], radius: 3.2 },
  { id: 'slot-left-2', name: '슬롯머신', pos: [-11.5, 0, 5.8], radius: 3.2 },
  { id: 'slot-right-1', name: '슬롯머신', pos: [11.5, 0, 2.0], radius: 3.2 },
  { id: 'slot-right-2', name: '슬롯머신', pos: [11.5, 0, 5.8], radius: 3.2 },
];

// 소파·의자 착석 구역 (2층 VIP 라운지 & 1층 대기석)
const SEAT_ZONES = [
  // 2F 체스터필드 라운지 세트 (중앙·좌·우 소파)
  {
    id: 'sofa-vip-center',
    type: 'seat',
    name: 'VIP 체스터필드 소파',
    pos: [0, 4.5, -13.4],
    sitPos: [0, 5.65, -13.35],
    lookAt: [0, 5.6, -5.0],
    radius: 2.8,
  },
  {
    id: 'sofa-vip-left',
    type: 'seat',
    name: 'VIP 왼쪽 암체어',
    pos: [-1.9, 4.5, -12.1],
    sitPos: [-1.85, 5.65, -12.1],
    lookAt: [2.0, 5.6, -12.1],
    radius: 2.3,
  },
  {
    id: 'sofa-vip-right',
    type: 'seat',
    name: 'VIP 오른쪽 암체어',
    pos: [1.9, 4.5, -12.1],
    sitPos: [1.85, 5.65, -12.1],
    lookAt: [-2.0, 5.6, -12.1],
    radius: 2.3,
  },
  // 2F 뒷벽 가죽 소파 2개
  {
    id: 'sofa-leather-left',
    type: 'seat',
    name: 'VIP 가죽 소파',
    pos: [-4.5, 4.5, -16.2],
    sitPos: [-4.5, 5.62, -16.05],
    lookAt: [-4.5, 5.55, -10.0],
    radius: 2.6,
  },
  {
    id: 'sofa-leather-right',
    type: 'seat',
    name: 'VIP 가죽 소파',
    pos: [4.5, 4.5, -16.2],
    sitPos: [4.5, 5.62, -16.05],
    lookAt: [4.5, 5.55, -10.0],
    radius: 2.6,
  },
  // 2F 스윙 체어 2개
  {
    id: 'swing-left',
    type: 'seat',
    name: 'VIP 스윙 체어',
    pos: [-7.5, 4.5, -11.5],
    sitPos: [-7.5, 5.7, -11.5],
    lookAt: [0, 5.6, -11.5],
    radius: 2.4,
  },
  {
    id: 'swing-right',
    type: 'seat',
    name: 'VIP 스윙 체어',
    pos: [7.5, 4.5, -11.5],
    sitPos: [7.5, 5.7, -11.5],
    lookAt: [0, 5.6, -11.5],
    radius: 2.4,
  },
  // 1F 로비 대기 소파 2개
  {
    id: 'waiting-left',
    type: 'seat',
    name: '로비 대기 소파',
    pos: [-4.5, 0, 8.5],
    sitPos: [-4.5, 1.15, 8.4],
    lookAt: [-4.5, 1.4, 2.0],
    radius: 2.5,
  },
  {
    id: 'waiting-right',
    type: 'seat',
    name: '로비 대기 소파',
    pos: [4.5, 0, 8.5],
    sitPos: [4.5, 1.15, 8.4],
    lookAt: [4.5, 1.4, 2.0],
    radius: 2.5,
  },
];

let scene, camera, renderer, controls, animationId;
const walkableMeshes = [];

// 1인칭 물리 상수 (착지 딜레이 제거 및 경쾌한 점프감)
const EYE_HEIGHT = 1.7;
const GRAVITY = 38.0;
const JUMP_FORCE = 9.5;
const MOVE_SPEED = 6.5;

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

defineExpose({ resumeWalk, pauseWalk });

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
  if (isGameModalOpen.value) return;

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

const buildArchitecture = (scene) => {
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x3b0d11, roughness: 0.85 });
  const vipFloorMat = new THREE.MeshStandardMaterial({ color: 0x22222b, roughness: 0.5 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1a1518, roughness: 0.9 });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x120f12, roughness: 0.9 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.75, roughness: 0.25 });

  // 1층 바닥 (26 x 29, z: -18 ~ +11)
  const floor1F = new THREE.Mesh(new THREE.BoxGeometry(26, 0.2, 29), floorMat);
  floor1F.position.set(0, -0.1, -3.5);
  floor1F.receiveShadow = true;
  scene.add(floor1F);
  walkableMeshes.push(floor1F);

  // 천장 (26 x 29, 높이 y = 9.5)
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(26, 0.2, 29), ceilingMat);
  ceiling.position.set(0, 9.6, -3.5);
  scene.add(ceiling);

  // 4면 벽 (뒷벽을 z: -18.2로 이동)
  const walls = [
    { size: [26, 9.5, 0.4], pos: [0, 4.75, -18.2] },
    { size: [26, 9.5, 0.4], pos: [0, 4.75, 11.2] },
    { size: [0.4, 9.5, 29], pos: [-13.2, 4.75, -3.5] },
    { size: [0.4, 9.5, 29], pos: [13.2, 4.75, -3.5] },
  ];
  walls.forEach(({ size, pos }) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(...size), wallMat);
    wall.position.set(...pos);
    wall.receiveShadow = true;
    scene.add(wall);
  });

  // 벽면 골드 몰딩 (뒷벽 위치에 맞춤)
  const trimZ = new THREE.Mesh(new THREE.BoxGeometry(26, 0.15, 0.1), goldMat);
  trimZ.position.set(0, 4.5, -17.95);
  scene.add(trimZ);

  // 2층 VIP 발코니 바닥 확장 (z: -7 ~ -18, 깊이 11m)
  const floor2F = new THREE.Mesh(new THREE.BoxGeometry(26, 0.3, 11), vipFloorMat);
  floor2F.position.set(0, 4.35, -12.5);
  floor2F.receiveShadow = true;
  scene.add(floor2F);
  walkableMeshes.push(floor2F);

  // 2층 난간 (계단 입구 x: ±9.5 부근 개방)
  const railings = [
    { w: 16.4, x: 0 },
    { w: 2.2, x: -11.9 },
    { w: 2.2, x: 11.9 },
  ];
  railings.forEach(({ w, x }) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 1.0, 0.12), goldMat);
    rail.position.set(x, 5.0, -7.06);
    scene.add(rail);
  });

  // 1F -> 2F 양쪽 계단 + 보행용 투명 경사로
  const stepCount = 15;
  const rampMat = new THREE.MeshBasicMaterial({ visible: false });
  const rampLength = Math.hypot(6.0, 4.5);
  const rampAngle = Math.atan2(4.5, 6.0);

  [-9.5, 9.5].forEach((xPos) => {
    for (let i = 0; i < stepCount; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, 0.42), vipFloorMat);
      step.position.set(xPos, (i + 1) * (4.5 / stepCount) - 0.15, -1.0 - (i + 0.5) * (6.0 / stepCount));
      step.receiveShadow = true;
      scene.add(step);
    }

    const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, rampLength), rampMat);
    ramp.position.set(xPos, 2.25, -4.0);
    ramp.rotation.x = rampAngle;
    scene.add(ramp);
    walkableMeshes.push(ramp);
  });
};

// 모델 자동 크기 정규화 + X/Z 중심 자동 정렬 + 바닥/천장 밀착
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

    // 1. 목표 높이(targetHeight) 기준으로 자동 스케일 계산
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

    // 2. X, Z 중심점을 지정 좌표에 정확히 맞추고, Y는 바닥/천장에 밀착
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
  const width = containerRef.value.clientWidth;
  const height = containerRef.value.clientHeight;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d0d12);

  camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
  camera.position.set(0, EYE_HEIGHT, 9);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  containerRef.value.appendChild(renderer.domElement);

  controls = new PointerLockControls(camera, renderer.domElement);
  renderer.domElement.addEventListener('click', () => {
    if (!isGameModalOpen.value) controls.lock();
  });

  const hemiLight = new THREE.HemisphereLight(0xffeeb1, 0x221515, 0.9);
  scene.add(hemiLight);

  const chandelierLight = new THREE.PointLight(0xffddaa, 90, 35);
  chandelierLight.position.set(0, 7.0, -1.5);
  chandelierLight.castShadow = true;
  scene.add(chandelierLight);

  const vipLight = new THREE.PointLight(0xffcc88, 65, 24);
  vipLight.position.set(0, 8.2, -12.5);
  scene.add(vipLight);

  buildArchitecture(scene);
  loadAllModels(scene);

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('resize', handleResize);

  const animate = () => {
    animationId = requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);

    // 착석 중에는 좌석 위치 고정, 아닐 때만 1인칭 이동·중력 처리
    if (seatedZone.value) {
      camera.position.lerp(seatTargetPos, Math.min(1, delta * 10));
    } else if (controls.isLocked && !isGameModalOpen.value) {
      const moveZ = Number(moveState.forward) - Number(moveState.backward);
      const moveX = Number(moveState.right) - Number(moveState.left);
      controls.moveForward(moveZ * MOVE_SPEED * delta);
      controls.moveRight(moveX * MOVE_SPEED * delta);

      // 1. 외곽 벽 충돌 제한
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -12.3, 12.3);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -17.3, 10.3);

      // 2. 2층 울타리(난간) 뚫림 방지 (양쪽 계단 출입구 제외)
      const currentFeetY = camera.position.y - EYE_HEIGHT;
      if (currentFeetY >= 3.8) {
        const atLeftStair = camera.position.x >= -10.6 && camera.position.x <= -8.4;
        const atRightStair = camera.position.x >= 8.4 && camera.position.x <= 10.6;
        if (!atLeftStair && !atRightStair && camera.position.z > -7.5) {
          camera.position.z = -7.5;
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

    // 5. 카메라 기준 가장 가까운 게임 테이블 또는 소파 감지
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
  background-color: #0d0d12;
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

.hud-guide {
  position: absolute;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  padding: 8px 16px;
  background: rgba(0, 0, 0, 0.65);
  color: #f5d78e;
  border: 1px solid rgba(212, 175, 55, 0.4);
  border-radius: 20px;
  font-size: 0.85rem;
  pointer-events: none;
  z-index: 10;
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