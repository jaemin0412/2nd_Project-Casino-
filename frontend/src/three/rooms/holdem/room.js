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
  { key: 'gunRackBackLeft', position: [-5.7, 2.05, -6.85], rotation: [0, 0, 0], lightPos: [-5.7, 2.45, -5.85] },
  { key: 'gunRackBackRight', position: [5.7, 2.05, -6.85], rotation: [0, 0, 0], lightPos: [5.7, 2.45, -5.85] },
  { key: 'gunRackLeftRear', position: [-6.9, 1.95, -2.8], rotation: [0, Math.PI / 2, 0], lightPos: [-5.9, 2.35, -2.8] },
  { key: 'gunRackLeftFront', position: [-6.9, 1.95, 5.7], rotation: [0, Math.PI / 2, 0], lightPos: [-5.9, 2.35, 5.7] },
  { key: 'gunRackRightRear', position: [6.9, 1.95, -4.4], rotation: [0, -Math.PI / 2, 0], lightPos: [5.9, 2.35, -4.4] },
  { key: 'gunRackRightFront', position: [6.9, 1.95, 5.7], rotation: [0, -Math.PI / 2, 0], lightPos: [5.9, 2.35, 5.7] },
];

const HOLDEM_LAYOUT = [
  { key: 'pokerTable', file: 'poker_table.glb', position: [-3.5, 0, -1.4], rotation: [0, Math.PI, 0], scale: 3.4, snapBottomY: 0, collider: { size: [7.6, 1.35, 5.2] } },
  { key: 'velvetCurtainRear', file: 'velvet_curtain.glb', position: [0.35, 0, -3.75], rotation: [0, Math.PI / 2, 0], scale: 3.4, snapBottomY: 0, collider: { size: [0.8, 3.6, 4.2] } },
  { key: 'velvetCurtainBack', file: 'velvet_curtain.glb', position: [0.35, 0, -0.35], rotation: [0, Math.PI / 2, 0], scale: 3.4, snapBottomY: 0, collider: { size: [0.8, 3.6, 4.2] } },
  { key: 'velvetCurtainMid', file: 'velvet_curtain.glb', position: [0.35, 0, 3.05], rotation: [0, Math.PI / 2, 0], scale: 3.4, snapBottomY: 0, collider: { size: [0.8, 3.6, 4.2] } },
  { key: 'snackBarLeft', file: 'snack_bar.glb', position: [-5.95, 0, 4.35], rotation: [0, Math.PI / 2, 0], scale: 4.1, snapBottomY: 0, collider: { size: [2.7, 2.4, 5.4] } },
  { key: 'snackBarRight', file: 'snack_bar.glb', position: [5.95, 0, 4.35], rotation: [0, -Math.PI / 2, 0], scale: 4.1, snapBottomY: 0, collider: { size: [2.7, 2.4, 5.4] } },
  { key: 'seotdaPan', file: 'seotda_pan.glb', position: [4.2, 0, -1.6], rotation: [0, -0.35, 0], scale: 3.1, snapBottomY: 0, collider: null },
  { key: 'stackedCash1', file: 'stacked_cash.glb', position: [2.65, 0, -0.75], rotation: [0, 0.25, 0], scale: 0.62, snapBottomY: 0, collider: null },
  { key: 'stackedCash2', file: 'stacked_cash.glb', position: [5.65, 0, -0.65], rotation: [0, -0.6, 0], scale: 0.68, snapBottomY: 0, collider: null },
  { key: 'stackedCash3', file: 'stacked_cash.glb', position: [2.95, 0, -2.95], rotation: [0, 1.1, 0], scale: 0.58, snapBottomY: 0, collider: null },
  { key: 'stackedCash4', file: 'stacked_cash.glb', position: [5.45, 0, -2.85], rotation: [0, -1.05, 0], scale: 0.72, snapBottomY: 0, collider: null },
  { key: 'stackedCash5', file: 'stacked_cash.glb', position: [4.25, 0, -3.75], rotation: [0, 0.45, 0], scale: 0.6, snapBottomY: 0, collider: null },
  { key: 'cashInBag', file: 'cash_in_bag.glb', position: [2.35, 0, -1.95], rotation: [0, 0.55, 0], scale: 1.15, snapBottomY: 0, collider: { size: [0.9, 0.75, 0.9] } },
  { key: 'safeLeft', file: 'storage_cabinet.glb', position: [-3.8, 0, -6.55], rotation: [0, 0, 0], scale: 2.0, snapBottomY: 0, collider: { size: [2.3, 2.6, 1.2] } },
  { key: 'safeCenter', file: 'storage_cabinet.glb', position: [0, 0, -6.55], rotation: [0, 0, 0], scale: 2.0, snapBottomY: 0, collider: { size: [2.3, 2.6, 1.2] } },
  { key: 'safeRight', file: 'storage_cabinet.glb', position: [3.8, 0, -6.55], rotation: [0, 0, 0], scale: 2.0, snapBottomY: 0, collider: { size: [2.3, 2.6, 1.2] } },
  ...GUN_RACK_LAYOUT.map((rack) => ({
    key: rack.key,
    file: 'gun_rack.glb',
    position: rack.position,
    rotation: rack.rotation,
    scale: 1.75,
    collider: null,
  })),
];

const HOLDEM_CARD_STAFF_MODEL = {
  file: 'reception/receptionist.glb',
  pos: [-6.35, 0, -3.45],
  rotY: 0.45,
  targetHeight: 1.72,
  snapBottomY: 0,
  noCastShadow: false,
};

const HOLDEM_RECEPTION_STAFF_MODELS = [];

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
      new THREE.Vector3(item.position[0], item.position[1] + item.collider.size[1] / 2, item.position[2]),
      new THREE.Vector3(...item.collider.size)
    ),
  }));
}

function collectAnchorsBySourceFile(group) {
  const anchors = {};
  const fileToKey = new Map(HOLDEM_LAYOUT.map((item) => [`${BASE}/${item.file}`, item.key]));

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

  // 좌측으로 이동한 안내 데스크/요원 조명 (눈부심 완화)
  const deskLight = new THREE.PointLight(0xffdfad, 2.0, 6, 2.0);
  deskLight.position.set(-2.55, 2.35, 6.2);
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

function createDoorEmblemTexture(mode) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#181210';
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 232, 296);

  if (mode === 'poker') {
    ctx.fillStyle = '#f8e3a1';
    ctx.font = 'bold 74px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('♠  ♥', 128, 118);
    ctx.fillStyle = '#e5b94c';
    ctx.fillText('♦  ♣', 128, 206);
  } else {
    // 섯다(화투패) 문양 프레임 + 광/별 엠블럼
    ctx.fillStyle = '#3b121b';
    ctx.fillRect(46, 54, 164, 212);
    ctx.strokeStyle = '#f8e3a1';
    ctx.lineWidth = 5;
    ctx.strokeRect(46, 54, 164, 212);

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(128, 142, 42, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('光', 128, 144);
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('섯다', 128, 224);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildExitDoorMesh(group) {
  const existing = group.getObjectByName('holdem_exit_door');
  if (existing) group.remove(existing);
  group.userData.holdemExitBuilt = true;

  const doorGroup = new THREE.Group();
  doorGroup.name = 'holdem_exit_door';
  doorGroup.position.set(0, 0, 7.55);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2a1b14, roughness: 0.45, metalness: 0.4 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.88 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x1e1512, roughness: 0.5, metalness: 0.25 });

  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.35, 0.34), frameMat);
  leftPost.position.set(-1.54, 1.675, 0);
  const rightPost = leftPost.clone();
  rightPost.position.x = 1.54;
  const header = new THREE.Mesh(new THREE.BoxGeometry(3.36, 0.32, 0.38), frameMat);
  header.position.set(0, 3.22, 0.02);
  const headerTrim = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.07, 0.44), goldMat);
  headerTrim.position.set(0, 3.05, 0.04);
  doorGroup.add(leftPost, rightPost, header, headerTrim);

  const modes = ['poker', 'seotda'];
  [-1, 1].forEach((side, idx) => {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.36, 2.96, 0.18), leafMat);
    leaf.position.set(side * 0.7, 1.48, 0);

    const emblemMat = new THREE.MeshBasicMaterial({
      map: createDoorEmblemTexture(modes[idx]),
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    // 방 안쪽(-Z)과 바깥쪽(+Z) 모두 보이게 배치
    const emblemFront = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 1.42), emblemMat);
    emblemFront.position.set(side * 0.7, 1.88, 0.11);
    const emblemBack = emblemFront.clone();
    emblemBack.rotation.y = Math.PI;
    emblemBack.position.z = -0.11;

    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.44, 12), goldMat);
    handleBar.position.set(side * 0.18, 1.05, 0.16);
    const handleBack = handleBar.clone();
    handleBack.position.z = -0.16;

    doorGroup.add(leaf, emblemFront, emblemBack, handleBar, handleBack);
  });

  // 상단 Card Room 간판 (프레임보다 확실히 앞/뒤로 돌출)
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0b0e14';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#f8e3a1';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Card Room', 256, 66);

  const signTex = new THREE.CanvasTexture(canvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signMat = new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide });

  const signBack = new THREE.Mesh(new THREE.BoxGeometry(3.56, 0.96, 0.1), frameMat);
  signBack.position.set(0, 3.92, 0);
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(3.42, 0.84), signMat);
  signFront.position.set(0, 3.92, 0.07);
  const signRear = signFront.clone();
  signRear.rotation.y = Math.PI;
  signRear.position.z = -0.07;

  doorGroup.add(signBack, signFront, signRear);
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

  if (scene) scene.add(roomGroup);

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
        x: -2.55,
        z: 6.4,
        color: 0x491724,
        title: '홀덤 · 섯다 안내',
        compact: true,
        staffLight: 2.0,
        staffOffsetX: -1.15,
        staffYaw: Math.PI / 2,
        speakingRange: 1.25,
        lines: [
          '왼쪽 테이블에서 텍사스 홀덤에 참가할 수 있습니다.',
          '오른쪽 커튼 안쪽에서 섯다판에 바로 입장할 수 있습니다.',
          '정면 Card Room 문(E)을 통해 메인 로비로 돌아갈 수 있습니다.',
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
    { id: 'holdem-table', type: 'poker', label: '홀덤 테이블 입장', pos: [-3.5, 0, -1.4], radius: 4.0 },
    { id: 'seotda', type: 'seotda', label: '섯다판 입장', pos: [4.2, 0, -1.6], radius: 3.4 },
    { id: 'lobby-room', type: 'portal', label: '메인 로비로 이동', pos: [0, 0, 6.8], radius: 2.3 },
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
      'E키로 Card Room 문을 사용하면 메인 로비로 이동합니다.',
    ],
  }),
};