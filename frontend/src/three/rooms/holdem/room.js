import * as THREE from 'three';
import { loadRoomModels } from '../../common/modelLoader';

const MODEL_BASE_PATH = '/models/holdem';
const BASE = 'holdem';

export const HOLDEM_MODELS = {
  cashInBag: `${MODEL_BASE_PATH}/cash_in_bag.glb`,
  gunRack: `${MODEL_BASE_PATH}/gun_rack.glb`,
  pokerTable: `${MODEL_BASE_PATH}/poker_table.glb`,
  seotdaPan: `${MODEL_BASE_PATH}/seotda_pan.glb`,
  snackBar: `${MODEL_BASE_PATH}/snack_bar.glb`,
  stackedCash: `${MODEL_BASE_PATH}/stacked_cash.glb`,
  storageCabinet: `${MODEL_BASE_PATH}/storage_cabinet.glb`,
  velvetCurtain: `${MODEL_BASE_PATH}/velvet_curtain.glb`,
};

/**
 * 레이아웃 요약
 * - 홀덤 테이블: 대폭 확대 + 좌측 중간 배치
 * - 벨벳 커튼: 세로(Z축) 방향으로 회전 후 북쪽 벽(-Z) 쪽에 밀착해 좌/우 공간 분리 파티션 구성
 * - 스낵바: 좌/우 확대 복제 배치
 * - 섯다판: 우측 바닥 확대 배치
 * - 돈뭉치(stacked_cash): 크기 축소 후 섯다판 주변 복제 배치
 * - 금고(storage_cabinet): 북쪽 벽 뒤편 3개 일렬 배치
 * - 건랙(gun_rack): snapBottomY 제거 + 공중(y=1.85~2.05) 벽 밀착 진열대 배치
 */
const HOLDEM_LAYOUT = [
  // 1. 홀덤 테이블 (확대 + 왼쪽 중간)
  {
    key: 'pokerTable',
    file: 'poker_table.glb',
    position: [-3.3, 0, 0.4],
    rotation: [0, Math.PI / 2, 0],
    scale: 3.4,
    snapBottomY: 0,
    collider: { size: [5.2, 1.35, 7.6] },
  },

  // 2. 세로 방향 커튼 (북쪽 벽과 붙여서 좌/우 공간 분리)
  {
    key: 'velvetCurtainBack',
    file: 'velvet_curtain.glb',
    position: [0, 0, -5.3],
    rotation: [0, Math.PI / 2, 0],
    scale: 3.8,
    snapBottomY: 0,
    collider: { size: [0.8, 3.6, 5.2] },
  },
  {
    key: 'velvetCurtainMid',
    file: 'velvet_curtain.glb',
    position: [0, 0, -1.6],
    rotation: [0, Math.PI / 2, 0],
    scale: 3.6,
    snapBottomY: 0,
    collider: { size: [0.8, 3.6, 4.6] },
  },

  // 3. 입장 기준 왼쪽 / 오른쪽 스낵바 (확대 복제)
  {
    key: 'snackBarLeft',
    file: 'snack_bar.glb',
    position: [-5.8, 0, 3.4],
    rotation: [0, Math.PI / 2, 0],
    scale: 2.75,
    snapBottomY: 0,
    collider: { size: [2.1, 1.8, 4.4] },
  },
  {
    key: 'snackBarRight',
    file: 'snack_bar.glb',
    position: [5.8, 0, 3.4],
    rotation: [0, -Math.PI / 2, 0],
    scale: 2.75,
    snapBottomY: 0,
    collider: { size: [2.1, 1.8, 4.4] },
  },

  // 4. 오른쪽 바닥 섯다판 (확대)
  {
    key: 'seotdaPan',
    file: 'seotda_pan.glb',
    position: [4.0, 0, -1.2],
    rotation: [0, -0.35, 0],
    scale: 3.1,
    snapBottomY: 0,
    collider: null,
  },

  // 5. 섯다판 주변 돈뭉치 (크기 축소 + 다중 복제)
  {
    key: 'stackedCash1',
    file: 'stacked_cash.glb',
    position: [2.45, 0, -0.35],
    rotation: [0, 0.25, 0],
    scale: 0.62,
    snapBottomY: 0,
    collider: null,
  },
  {
    key: 'stackedCash2',
    file: 'stacked_cash.glb',
    position: [5.55, 0, -0.25],
    rotation: [0, -0.6, 0],
    scale: 0.68,
    snapBottomY: 0,
    collider: null,
  },
  {
    key: 'stackedCash3',
    file: 'stacked_cash.glb',
    position: [2.75, 0, -2.55],
    rotation: [0, 1.1, 0],
    scale: 0.58,
    snapBottomY: 0,
    collider: null,
  },
  {
    key: 'stackedCash4',
    file: 'stacked_cash.glb',
    position: [5.35, 0, -2.45],
    rotation: [0, -1.05, 0],
    scale: 0.72,
    snapBottomY: 0,
    collider: null,
  },
  {
    key: 'stackedCash5',
    file: 'stacked_cash.glb',
    position: [4.05, 0, -3.35],
    rotation: [0, 0.45, 0],
    scale: 0.6,
    snapBottomY: 0,
    collider: null,
  },

  // 6. 현금 가방
  {
    key: 'cashInBag',
    file: 'cash_in_bag.glb',
    position: [2.15, 0, -1.55],
    rotation: [0, 0.55, 0],
    scale: 1.15,
    snapBottomY: 0,
    collider: { size: [0.9, 0.75, 0.9] },
  },

  // 7. 뒤편(북쪽 벽) 금고 3개 일렬 배치
  {
    key: 'safeLeft',
    file: 'storage_cabinet.glb',
    position: [-3.8, 0, -6.55],
    rotation: [0, 0, 0],
    scale: 2.0,
    snapBottomY: 0,
    collider: { size: [2.3, 2.6, 1.2] },
  },
  {
    key: 'safeCenter',
    file: 'storage_cabinet.glb',
    position: [0, 0, -6.55],
    rotation: [0, 0, 0],
    scale: 2.0,
    snapBottomY: 0,
    collider: { size: [2.3, 2.6, 1.2] },
  },
  {
    key: 'safeRight',
    file: 'storage_cabinet.glb',
    position: [3.8, 0, -6.55],
    rotation: [0, 0, 0],
    scale: 2.0,
    snapBottomY: 0,
    collider: { size: [2.3, 2.6, 1.2] },
  },

  // 8. 벽면 공중 진열대형 gun_rack (snapBottomY 미사용 -> 공중 고정)
  {
    key: 'gunRackBackLeft',
    file: 'gun_rack.glb',
    position: [-5.7, 2.05, -6.85],
    rotation: [0, 0, 0],
    scale: 1.75,
    collider: null,
  },
  {
    key: 'gunRackBackRight',
    file: 'gun_rack.glb',
    position: [5.7, 2.05, -6.85],
    rotation: [0, 0, 0],
    scale: 1.75,
    collider: null,
  },
  {
    key: 'gunRackLeftRear',
    file: 'gun_rack.glb',
    position: [-6.9, 1.95, -2.6],
    rotation: [0, Math.PI / 2, 0],
    scale: 1.75,
    collider: null,
  },
  {
    key: 'gunRackLeftFront',
    file: 'gun_rack.glb',
    position: [-6.9, 1.95, 5.6],
    rotation: [0, Math.PI / 2, 0],
    scale: 1.75,
    collider: null,
  },
  {
    key: 'gunRackRightRear',
    file: 'gun_rack.glb',
    position: [6.9, 1.95, -4.4],
    rotation: [0, -Math.PI / 2, 0],
    scale: 1.75,
    collider: null,
  },
  {
    key: 'gunRackRightFront',
    file: 'gun_rack.glb',
    position: [6.9, 1.95, 5.6],
    rotation: [0, -Math.PI / 2, 0],
    scale: 1.75,
    collider: null,
  },
];

export const HOLDEM_MODEL_CONFIGS = HOLDEM_LAYOUT.map((item) => ({
  file: `${BASE}/${item.file}`,
  pos: item.position,
  rotY: item.rotation[1] ?? 0,
  scale: item.scale,
  ...(item.snapBottomY !== undefined ? { snapBottomY: item.snapBottomY } : {}),
}));

function buildHoldemColliders() {
  return HOLDEM_LAYOUT.filter((item) => item.collider).map((item) => ({
    name: item.key,
    box: new THREE.Box3().setFromCenterAndSize(
      new THREE.Vector3(
        item.position[0],
        item.position[1] + item.collider.size[1] / 2,
        item.position[2]
      ),
      new THREE.Vector3(...item.collider.size)
    ),
  }));
}

function collectAnchorsBySourceFile(group) {
  const anchors = {};
  const fileToKey = new Map(
    HOLDEM_LAYOUT.map((item) => [`${BASE}/${item.file}`, item.key])
  );

  group.traverse((obj) => {
    const sourceFile = obj.userData?.sourceModelFile;
    const key = sourceFile ? fileToKey.get(sourceFile) : null;
    if (key && !anchors[key]) {
      anchors[key] = new THREE.Group();
      anchors[key].name = key;
    }
  });

  for (const item of HOLDEM_LAYOUT) {
    if (!anchors[item.key]) {
      const fallback = new THREE.Group();
      fallback.name = item.key;
      fallback.position.set(...item.position);
      fallback.rotation.set(...item.rotation);
      anchors[item.key] = fallback;
    }
  }

  return anchors;
}

export async function createHoldemRoom(options = {}) {
  const { scene, includeColliders = true, onProgress } = options;

  const roomGroup = new THREE.Group();
  roomGroup.name = 'holdem_room';

  await loadRoomModels(roomGroup, HOLDEM_MODEL_CONFIGS, onProgress);

  const anchors = collectAnchorsBySourceFile(roomGroup);
  const colliders = includeColliders ? buildHoldemColliders() : [];

  if (scene) {
    scene.add(roomGroup);
  }

  return {
    group: roomGroup,
    anchors,
    colliders,
    dispose() {
      roomGroup.traverse((obj) => {
        if (obj.isMesh && !obj.userData?.isCachedModel) {
          obj.geometry?.dispose?.();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m?.dispose?.());
        }
      });
    },
  };
}

export const holdemRoom = {
  id: 'holdem-room',
  bannerName: "TEXAS HOLD'EM ROOM",
  size: { width: 16, height: 4.5, depth: 16 },
  spawnPos: [0, 1.7, 6.4],
  spawnLookAt: [0, 1.2, -1.5],
  models: HOLDEM_MODEL_CONFIGS,
  colliders: buildHoldemColliders(),
  interactables: [
    {
      id: 'holdem-table',
      type: 'poker',
      label: '홀덤 테이블 입장',
      pos: [-3.3, 0, 0.4],
      radius: 4.0,
    },
    {
      id: 'seotda-zone',
      type: 'poker',
      label: '섯다판 입장',
      pos: [4.0, 0, -1.2],
      radius: 3.2,
    },
    {
      id: 'lobby-room',
      type: 'portal',
      label: '메인 로비로 이동',
      pos: [0, 0, 7.2],
      radius: 2.2,
    },
  ],
  seats: [],
  returnSpawns: {
    'lobby-room': { pos: [0, 1.7, 6.4], lookAt: [0, 1.2, -1.5] },
  },
  createRuntime({ group, colliders } = {}) {
    const anchors = group ? collectAnchorsBySourceFile(group) : {};
    return {
      anchors,
      colliders: colliders || [],
      update() {},
      dispose() {},
    };
  },
};