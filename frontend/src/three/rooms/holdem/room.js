import * as THREE from 'three';
import { loadRoomModels } from '../../common/modelLoader';
import { addRoomGuideDisplay, withRoomGuide } from '../../common/roomGuideDisplay.js';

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

const GUN_RACK_LAYOUT = [
  {
    key: 'gunRackBackLeft',
    position: [-5.7, 2.05, -6.85],
    rotation: [0, 0, 0],
    lightPos: [-5.7, 2.45, -5.85],
  },
  {
    key: 'gunRackBackRight',
    position: [5.7, 2.05, -6.85],
    rotation: [0, 0, 0],
    lightPos: [5.7, 2.45, -5.85],
  },
  {
    key: 'gunRackLeftRear',
    position: [-6.9, 1.95, -2.8],
    rotation: [0, Math.PI / 2, 0],
    lightPos: [-5.9, 2.35, -2.8],
  },
  {
    key: 'gunRackLeftFront',
    position: [-6.9, 1.95, 5.7],
    rotation: [0, Math.PI / 2, 0],
    lightPos: [-5.9, 2.35, 5.7],
  },
  {
    key: 'gunRackRightRear',
    position: [6.9, 1.95, -4.4],
    rotation: [0, -Math.PI / 2, 0],
    lightPos: [5.9, 2.35, -4.4],
  },
  {
    key: 'gunRackRightFront',
    position: [6.9, 1.95, 5.7],
    rotation: [0, -Math.PI / 2, 0],
    lightPos: [5.9, 2.35, 5.7],
  },
];

const HOLDEM_LAYOUT = [
  // 1. 홀덤 테이블 (안쪽 좌측으로 이동해 간식 바와 거리 확보)
  {
    key: 'pokerTable',
    file: 'poker_table.glb',
    position: [-3.5, 0, -1.4],
    rotation: [0, Math.PI, 0],
    scale: 3.4,
    snapBottomY: 0,
    collider: { size: [7.6, 1.35, 5.2] },
  },

  // 2. 세로 방향 커튼 (높이 3.4 통일 + 빈 공간에 커튼 1개 추가)
  {
    key: 'velvetCurtainRear',
    file: 'velvet_curtain.glb',
    position: [0.35, 0, -3.75],
    rotation: [0, Math.PI / 2, 0],
    scale: 3.4,
    snapBottomY: 0,
    collider: { size: [0.8, 3.6, 4.2] },
  },
  {
    key: 'velvetCurtainBack',
    file: 'velvet_curtain.glb',
    position: [0.35, 0, -0.35],
    rotation: [0, Math.PI / 2, 0],
    scale: 3.4,
    snapBottomY: 0,
    collider: { size: [0.8, 3.6, 4.2] },
  },
  {
    key: 'velvetCurtainMid',
    file: 'velvet_curtain.glb',
    position: [0.35, 0, 3.05],
    rotation: [0, Math.PI / 2, 0],
    scale: 3.4,
    snapBottomY: 0,
    collider: { size: [0.8, 3.6, 4.2] },
  },

  // 3. 입장 기준 왼쪽 / 오른쪽 간식 진열대
  {
    key: 'snackBarLeft',
    file: 'snack_bar.glb',
    position: [-5.95, 0, 4.35],
    rotation: [0, Math.PI / 2, 0],
    scale: 4.1,
    snapBottomY: 0,
    collider: { size: [2.7, 2.4, 5.4] },
  },
  {
    key: 'snackBarRight',
    file: 'snack_bar.glb',
    position: [5.95, 0, 4.35],
    rotation: [0, -Math.PI / 2, 0],
    scale: 4.1,
    snapBottomY: 0,
    collider: { size: [2.7, 2.4, 5.4] },
  },

  // 4. 오른쪽 바닥 섯다판
  {
    key: 'seotdaPan',
    file: 'seotda_pan.glb',
    position: [4.2, 0, -1.6],
    rotation: [0, -0.35, 0],
    scale: 3.1,
    snapBottomY: 0,
    collider: null,
  },

  // 5. 섯다판 주변 돈뭉치
  {
    key: 'stackedCash1',
    file: 'stacked_cash.glb',
    position: [2.65, 0, -0.75],
    rotation: [0, 0.25, 0],
    scale: 0.62,
    snapBottomY: 0,
    collider: null,
  },
  {
    key: 'stackedCash2',
    file: 'stacked_cash.glb',
    position: [5.65, 0, -0.65],
    rotation: [0, -0.6, 0],
    scale: 0.68,
    snapBottomY: 0,
    collider: null,
  },
  {
    key: 'stackedCash3',
    file: 'stacked_cash.glb',
    position: [2.95, 0, -2.95],
    rotation: [0, 1.1, 0],
    scale: 0.58,
    snapBottomY: 0,
    collider: null,
  },
  {
    key: 'stackedCash4',
    file: 'stacked_cash.glb',
    position: [5.45, 0, -2.85],
    rotation: [0, -1.05, 0],
    scale: 0.72,
    snapBottomY: 0,
    collider: null,
  },
  {
    key: 'stackedCash5',
    file: 'stacked_cash.glb',
    position: [4.25, 0, -3.75],
    rotation: [0, 0.45, 0],
    scale: 0.6,
    snapBottomY: 0,
    collider: null,
  },

  // 6. 현금 가방
  {
    key: 'cashInBag',
    file: 'cash_in_bag.glb',
    position: [2.35, 0, -1.95],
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

  // 8. 벽면 공중 진열대형 gun_rack
  ...GUN_RACK_LAYOUT.map((rack) => ({
    key: rack.key,
    file: 'gun_rack.glb',
    position: rack.position,
    rotation: rack.rotation,
    scale: 1.75,
    collider: null,
  })),
];

// 카드 든 모델: 홀덤 테이블 1인석 뒤쪽 여백에 배치 (테이블과 비겹침)
const HOLDEM_CARD_STAFF_MODEL = {
  file: 'reception/receptionist.glb',
  pos: [-6.35, 0, -3.45],
  rotY: 0.45,
  targetHeight: 1.72,
  snapBottomY: 0,
  noCastShadow: false,
};

// 안내요원 1명(yuna.glb)만 안내 데스크 뒤편에 배치
const HOLDEM_RECEPTION_STAFF_MODELS = [
  {
    file: 'reception/yuna.glb',
    pos: [2.0, 0, 7.15],
    rotY: Math.PI,
    targetHeight: 1.68,
    snapBottomY: 0,
    noCastShadow: false,
  },
];

export const HOLDEM_MODEL_CONFIGS = [
  ...HOLDEM_LAYOUT.map((item) => ({
    file: `${BASE}/${item.file}`,
    pos: item.position,
    rotY: item.rotation[1] ?? 0,
    scale: item.scale,
    ...(item.snapBottomY !== undefined ? { snapBottomY: item.snapBottomY } : {}),
  })),
  HOLDEM_CARD_STAFF_MODEL,
  ...HOLDEM_RECEPTION_STAFF_MODELS,
];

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

function attachHoldemLighting(group) {
  const lights = [];

  const hemi = new THREE.HemisphereLight(0xfff1d6, 0x26211e, 1.35);
  hemi.position.set(0, 6, 0);
  group.add(hemi);
  lights.push(hemi);

  const ceilingFill = new THREE.PointLight(0xffdfb0, 26, 28, 1.4);
  ceilingFill.position.set(0, 3.8, 0.5);
  group.add(ceilingFill);
  lights.push(ceilingFill);

  const frontFill = new THREE.DirectionalLight(0xfff5e4, 1.15);
  frontFill.position.set(3, 6, 8);
  group.add(frontFill);
  lights.push(frontFill);

  const backFill = new THREE.DirectionalLight(0xdce6ff, 0.75);
  backFill.position.set(-4, 5, -8);
  group.add(backFill);
  lights.push(backFill);

  const deskLight = new THREE.PointLight(0xffdfad, 14, 8, 1.6);
  deskLight.position.set(2.0, 2.5, 6.2);
  group.add(deskLight);
  lights.push(deskLight);

  for (const rack of GUN_RACK_LAYOUT) {
    const rackLight = new THREE.PointLight(0xffcf78, 7.5, 6.2, 1.8);
    rackLight.position.set(...rack.lightPos);
    rackLight.name = `${rack.key}_light`;
    group.add(rackLight);
    lights.push(rackLight);
  }

  return lights;
}

function buildExitDoorMesh(group) {
  if (group.userData.holdemExitBuilt) return;
  group.userData.holdemExitBuilt = true;

  const doorGroup = new THREE.Group();
  doorGroup.name = 'holdem_exit_door';
  doorGroup.position.set(0, 0, 7.55);

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xc5a66a,
    metalness: 0.65,
    roughness: 0.35,
  });
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x3b121b,
    roughness: 0.55,
    metalness: 0.15,
  });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.3, 0.25), frameMat);
  frame.position.set(0, 1.65, 0);
  doorGroup.add(frame);

  const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.75, 3.0, 0.3), doorMat);
  leaf.position.set(0, 1.5, 0.02);
  doorGroup.add(leaf);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0c0d12';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);
  ctx.fillStyle = '#f8e3a1';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT TO LOBBY', 256, 64);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '24px sans-serif';
  ctx.fillText('메인 로비로 이동', 256, 102);

  const signTex = new THREE.CanvasTexture(canvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.85),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  sign.position.set(0, 3.85, 0.18);
  doorGroup.add(sign);

  group.add(doorGroup);
}

export async function createHoldemRoom(options = {}) {
  const { scene, includeColliders = true, onProgress } = options;

  const roomGroup = new THREE.Group();
  roomGroup.name = 'holdem_room';

  await loadRoomModels(roomGroup, HOLDEM_MODEL_CONFIGS, onProgress);
  buildExitDoorMesh(roomGroup);
  const lights = attachHoldemLighting(roomGroup);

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
      lights.forEach((light) => {
        light.parent?.remove(light);
        light.dispose?.();
      });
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

function createHoldemBaseRuntime({ group, colliders } = {}) {
  if (group) {
    buildExitDoorMesh(group);
    if (!group.userData.holdemGuideBuilt) {
      group.userData.holdemGuideBuilt = true;
      addRoomGuideDisplay(group, {
        x: 2.0,
        z: 6.4,
        color: 0x491724,
        title: '홀덤 · 섯다 안내',
        compact: true,
        staffLight: 13,
        staffYaw: -Math.PI / 2,
        speakingRange: 1.25,
        lines: [
          '왼쪽 테이블에서 텍사스 홀덤에 참가할 수 있습니다.',
          '오른쪽 커튼 안쪽에서 섯다판에 바로 입장할 수 있습니다.',
          '정면 출구 문(E)을 통해 메인 로비로 돌아갈 수 있습니다.',
        ],
      });
    }
  }

  const anchors = group ? collectAnchorsBySourceFile(group) : {};
  const lights = group ? attachHoldemLighting(group) : [];

  return {
    anchors,
    colliders: colliders || [],
    update() {},
    dispose() {
      lights.forEach((light) => {
        light.parent?.remove(light);
        light.dispose?.();
      });
    },
  };
}

export const holdemRoom = {
  id: 'holdem-room',
  bannerName: "TEXAS HOLD'EM ROOM",
  size: { width: 16, height: 4.5, depth: 16 },
  spawnPos: [0, 1.7, 5.6],
  spawnLookAt: [0, 1.2, -1.5],
  models: HOLDEM_MODEL_CONFIGS,
  colliders: buildHoldemColliders(),
  interactables: [
    {
      id: 'holdem-table',
      type: 'poker',
      label: '홀덤 테이블 입장',
      pos: [-3.5, 0, -1.4],
      radius: 4.0,
    },
    {
      id: 'seotda',
      type: 'seotda',
      label: '섯다판 입장',
      pos: [4.2, 0, -1.6],
      radius: 3.4,
    },
    {
      id: 'lobby-room',
      type: 'portal',
      label: '메인 로비로 이동',
      pos: [0, 0, 6.8],
      radius: 2.3,
    },
  ],
  seats: [],
  returnSpawns: {
    'lobby-room': { pos: [0, 1.7, 5.6], lookAt: [0, 1.2, -1.5] },
  },
  createRuntime: withRoomGuide(createHoldemBaseRuntime, {
    guideTitle: '홀덤 · 섯다 안내',
    guideLines: [
      '왼쪽 테이블에서 텍사스 홀덤에 참가할 수 있습니다.',
      '오른쪽 커튼 안쪽에서 섯다판에 바로 입장할 수 있습니다.',
      'E키로 출구 문(EXIT TO LOBBY)을 사용하면 메인 로비로 이동합니다.',
    ],
  }),
};