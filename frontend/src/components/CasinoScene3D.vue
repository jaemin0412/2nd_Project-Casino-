<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { useAuthStore } from '../stores/auth';
import { loadGLBModel } from '../utils/modelLoader';

const emit = defineEmits(['select-table']);
const auth = useAuthStore();

const containerRef = ref(null);
const hoveredGame = ref(null);
const isPointerLocked = ref(false);
const isSeatedState = ref(false);

let scene, camera, renderer, composer, animId;
const interactables = [];
const keys = {};

// 1인칭 이동 및 시선 상태
let isSeated = false;
let yaw = 0;
let pitch = -0.05;

// 카메라 보간 목표값
const standPos = new THREE.Vector3(0, 1.7, 9.0);
const targetCamPos = new THREE.Vector3(0, 1.7, 9.0);
const targetLookAt = new THREE.Vector3(0, 1.4, 0);
let useLookAtTarget = false;

// 3D 애니메이션 대상
let rouletteWheel = null;
let rouletteBallPivot = null;
let rouletteSpinSpeed = 0.015;
let slotReels = [];
let slotSpinTimer = 0;
let baccaratCards = [];
let baccaratDealTimer = 0;

// 2.5D 딜러 스탠디 & 환경 오브젝트
let baccaratDealer = null;
let rouletteDealer = null;
let dustParticles = null;
let jackpotLabelMesh = null;
let jackpotAmount = 12854900;
let jackpotTimer = 0;
let luckyWheelMesh = null;
let podiumRing = null;
const mixers = [];
let slotMeshGroup = null;
const tableBetChips = [];

const SEAT_PRESETS = {
  BACCARAT: {
    camPos: new THREE.Vector3(-4.5, 1.65, 2.2),
    lookAt: new THREE.Vector3(-4.5, 0.9, -0.5),
  },
  ROULETTE: {
    camPos: new THREE.Vector3(0, 1.75, 2.4),
    lookAt: new THREE.Vector3(0, 0.9, -0.6),
  },
  SLOT: {
    camPos: new THREE.Vector3(4.5, 1.55, 2.1),
    lookAt: new THREE.Vector3(4.5, 1.35, -0.5),
  },
};

// 텍스처 메이커 함수들
function makeSignTexture(title, subtitle, accentColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0c1016';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = accentColor;
  ctx.font = 'bold 52px Segoe UI';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 78);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '24px Segoe UI';
  ctx.fillText(subtitle, 256, 126);
  return new THREE.CanvasTexture(canvas);
}

// GTA 다이아몬드 카지노 스타일: 블랙 대리석 + 샴페인 골드 인레이 바닥
function makeFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#090b0f';
  ctx.fillRect(0, 0, 512, 512);

  // 미묘한 대리석 결(베인) 표현
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.moveTo(Math.random() * 512, Math.random() * 512);
    ctx.bezierCurveTo(
      Math.random() * 512, Math.random() * 512,
      Math.random() * 512, Math.random() * 512,
      Math.random() * 512, Math.random() * 512
    );
    ctx.stroke();
  }

  // 타일 구분선 & 샴페인 골드 라인
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 508, 508);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.08)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(20, 20, 472, 472);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  return tex;
}

// 다크 월넛 원목 + 차콜 패브릭 + 샴페인 골드 몰딩 벽면
function makeWallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // 상단 짙은 차콜 벽면
  ctx.fillStyle = '#111318';
  ctx.fillRect(0, 0, 512, 512);

  // 은은한 세로 스트라이프 질감
  ctx.fillStyle = 'rgba(255, 255, 255, 0.018)';
  for (let x = 0; x < 512; x += 16) {
    ctx.fillRect(x, 0, 6, 355);
  }

  // 하단 다크 월넛 원목 웨인스코팅
  ctx.fillStyle = '#1f120c';
  ctx.fillRect(0, 355, 512, 157);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 375, 224, 110);
  ctx.strokeRect(270, 375, 224, 110);

  // 샴페인 골드 몰딩 라인
  ctx.fillStyle = '#c9a648';
  ctx.fillRect(0, 350, 512, 7);
  ctx.fillRect(0, 498, 512, 10);

  // 상단 골드 아트데코 프레임
  ctx.strokeStyle = 'rgba(201, 166, 72, 0.45)';
  ctx.lineWidth = 5;
  ctx.strokeRect(36, 40, 440, 275);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(50, 54, 412, 247);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(6, 1);
  return tex;
}

// 바카라 펠트 실사 텍스처
function makeBaccaratFelt() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  // 기본 녹색 펠트
  ctx.fillStyle = '#0f5132';
  ctx.fillRect(0, 0, 512, 256);

  // 테이블 외곽 골드 테두리 및 반원
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, -40, 280, 0, Math.PI);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, -40, 240, 0, Math.PI);
  ctx.stroke();

  // 구역 텍스트
  ctx.font = 'bold 22px Times New Roman';
  ctx.textAlign = 'center';

  // TIE
  ctx.fillStyle = '#10b981';
  ctx.fillText('T  I  E   9 X', 256, 130);
  ctx.strokeRect(180, 105, 152, 35);

  // PLAYER
  ctx.fillStyle = '#3b82f6';
  ctx.fillText('P L A Y E R', 120, 185);
  ctx.lineWidth = 1;
  ctx.strokeRect(40, 160, 160, 38);

  // BANKER
  ctx.fillStyle = '#ef4444';
  ctx.fillText('B A N K E R', 392, 185);
  ctx.strokeRect(312, 160, 160, 38);

  // 장식 선들
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath();
  ctx.moveTo(256, 40);
  ctx.lineTo(256, 240);
  ctx.stroke();

  return new THREE.CanvasTexture(canvas);
}

// 룰렛 펠트 실사 텍스처
function makeRouletteFelt() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#134e4a';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, 492, 236);

  // 0~36 숫자 그리드 느낌 표현
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Segoe UI';
  ctx.textAlign = 'center';

  const rows = 3;
  const cols = 12;
  const startX = 60;
  const startY = 30;
  const cellW = 34;
  const cellH = 45;

  // 0 영역
  ctx.strokeRect(15, startY, 40, cellH * rows);
  ctx.fillText('0', 35, startY + (cellH * rows)/2 + 4);

  // 그리드 그리기
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const num = c * 3 + (3 - r);
      const x = startX + c * cellW;
      const y = startY + r * cellH;

      // 레드/블랙 구분색상 칠하기 (간단 패턴)
      const isRed = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36].includes(num);
      ctx.fillStyle = isRed ? '#991b1b' : '#0f172a';
      ctx.fillRect(x, y, cellW, cellH);

      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, cellW, cellH);

      ctx.fillStyle = '#ffffff';
      ctx.fillText(num.toString(), x + cellW / 2, y + cellH / 2 + 5);
    }
  }

  // 외곽 베팅구역 (1-18, EVEN, RED, BLACK, ODD, 19-36)
  const buyY = startY + rows * cellH + 10;
  const buyW = 75;
  const buyH = 40;
  const labels = ['1-18', 'EVEN', 'RED', 'BLACK', 'ODD', '19-36'];
  labels.forEach((lbl, idx) => {
    const x = startX + idx * buyW;
    ctx.fillStyle = lbl === 'RED' ? '#991b1b' : lbl === 'BLACK' ? '#0f172a' : 'transparent';
    if (ctx.fillStyle !== 'transparent') ctx.fillRect(x, buyY, buyW, buyH);
    ctx.strokeStyle = '#d4af37';
    ctx.strokeRect(x, buyY, buyW, buyH);

    ctx.fillStyle = '#f5d77f';
    ctx.fillText(lbl, x + buyW / 2, buyY + buyH / 2 + 5);
  });

  return new THREE.CanvasTexture(canvas);
}

// 대형 잭팟 전광판 텍스처 생성
function updateJackpotTexture(amount) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0a0d13';
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = '#d4af37';
  ctx.font = 'bold 22px Segoe UI';
  ctx.textAlign = 'center';
  ctx.fillText('GRAND JACKPOT', 256, 42);

  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 38px Courier New';
  ctx.shadowColor = '#facc15';
  ctx.shadowBlur = 12;
  ctx.fillText(`${amount.toLocaleString()} CHIPS`, 256, 92);

  const tex = new THREE.CanvasTexture(canvas);
  if (jackpotLabelMesh) {
    jackpotLabelMesh.material.map = tex;
    jackpotLabelMesh.material.needsUpdate = true;
  }
  return tex;
}

// 샹들리에 주변 먼지 파티클 생성
function buildDustParticles() {
  const count = 400;
  const geometry = new THREE.BufferGeometry();
  const positions = [];
  for (let i = 0; i < count; i++) {
    positions.push((Math.random() - 0.5) * 16); // X
    positions.push(Math.random() * 4.5 + 2.0); // Y
    positions.push((Math.random() - 0.5) * 16); // Z
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xffd700,
    size: 0.05,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
  });
  dustParticles = new THREE.Points(geometry, material);
  scene.add(dustParticles);
}

// 대형 잭팟 전광판 빌더
function buildJackpotBanner() {
  const group = new THREE.Group();
  group.position.set(0, 3.8, -6.92);

  const border = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.4, 0.15), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5 }));
  group.add(border);

  jackpotLabelMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(5.0, 1.2),
    new THREE.MeshBasicMaterial({ map: updateJackpotTexture(jackpotAmount) })
  );
  jackpotLabelMesh.position.z = 0.09;
  group.add(jackpotLabelMesh);

  scene.add(group);
}

// 테이블 집중 스포트라이트 + 은은한 빛기둥(Volumetric Cone)
function createTableSpotlight(x, z, color = 0xffd28a) {
  const spot = new THREE.SpotLight(color, 18, 12, Math.PI / 4.2, 0.55, 1.4);
  spot.position.set(x, 4.9, z + 0.3);
  spot.target.position.set(x, 0.8, z);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0005;
  scene.add(spot);
  scene.add(spot.target);

  // 공기 중 빛기둥 효과
  const coneGeo = new THREE.ConeGeometry(1.75, 4.2, 28, 1, true);
  const coneMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.045,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.set(x, 2.8, z + 0.15);
  cone.userData.noShadow = true;
  scene.add(cone);
}

// GTA 다이아몬드 카지노 스타일 중앙 포디움 & 럭키 휠
function buildCenterPodiumAndWheel() {
  const group = new THREE.Group();
  group.position.set(0, 0, 4.6);

  const marbleMat = new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.22, metalness: 0.35 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 });

  // 2단 원형 포디움
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.7, 0.16, 36), marbleMat);
  step1.position.y = 0.08;
  group.add(step1);

  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.18, 36), marbleMat);
  step2.position.y = 0.25;
  group.add(step2);

  // 회전하는 골드 네온 링
  podiumRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.22, 0.03, 12, 48),
    new THREE.MeshBasicMaterial({ color: 0xf5d77f })
  );
  podiumRing.rotation.x = Math.PI / 2;
  podiumRing.position.y = 0.35;
  podiumRing.userData.noShadow = true;
  group.add(podiumRing);

  // 럭키 휠 지지대
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.35, 16), goldMat);
  stand.position.y = 1.0;
  group.add(stand);

  // 럭키 휠 원판 텍스처
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const slices = 12;
  const colors = ['#991b1b', '#0f172a', '#b45309', '#1e293b'];
  for (let i = 0; i < slices; i++) {
    const start = (i / slices) * Math.PI * 2;
    const end = ((i + 1) / slices) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(256, 256);
    ctx.arc(256, 256, 245, start, end);
    ctx.closePath();
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(256, 256, 48, 0, Math.PI * 2);
  ctx.fillStyle = '#d4af37';
  ctx.fill();

  const wheelTex = new THREE.CanvasTexture(canvas);
  wheelTex.colorSpace = THREE.SRGBColorSpace;

  luckyWheelMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.88, 0.09, 36),
    [
      goldMat,
      new THREE.MeshStandardMaterial({ map: wheelTex, roughness: 0.35 }),
      new THREE.MeshStandardMaterial({ map: wheelTex, roughness: 0.35 }),
    ]
  );
  luckyWheelMesh.rotation.x = Math.PI / 2;
  luckyWheelMesh.position.y = 1.85;
  group.add(luckyWheelMesh);

  // 상단 포인터 화살표
  const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 4), goldMat);
  pointer.rotation.x = Math.PI;
  pointer.position.set(0, 2.82, 0.08);
  group.add(pointer);

  scene.add(group);
  createTableSpotlight(0, 4.6, 0xffe4a1);

  // 2) 기존 [-4.5, 0, 4.5] PointLight 루프를 지우고 스포트라이트로 교체
  createTableSpotlight(-4.5, -0.5, 0xffd79a); // 바카라
  createTableSpotlight(0, -0.6, 0xffd79a);    // 룰렛
  createTableSpotlight(4.5, -0.5, 0xffe4a1);  // 슬롯
}

// public/models/ 에 .glb 파일이 있으면 기존 도형/스프라이트를 실제 3D 모델로 자동 교체
async function loadCustomModels() {
  // 1) 슬롯 머신 교체 (/models/slot.glb)
  const slotModel = await loadGLBModel('/models/slot.glb', {
    targetHeight: 2.15,
    position: [4.5, 0, -0.5],
    rotationY: 0,
  });
  if (slotModel) {
    if (slotMeshGroup) slotMeshGroup.visible = false;
    tagInteractable(slotModel.group, 'SLOT', '슬롯 머신');
    scene.add(slotModel.group);
    if (slotModel.mixer) mixers.push(slotModel.mixer);
  }

  // 2) 바카라 & 룰렛 3D 딜러 교체 (/models/dealer.glb)
  const baccaratDealer3D = await loadGLBModel('/models/dealer.glb', {
    targetHeight: 1.78,
    position: [-4.5, 0, -1.75],
    rotationY: 0,
  });
  if (baccaratDealer3D) {
    if (baccaratDealer?.group) baccaratDealer.group.visible = false;
    scene.add(baccaratDealer3D.group);
    if (baccaratDealer3D.mixer) mixers.push(baccaratDealer3D.mixer);
  }

  const rouletteDealer3D = await loadGLBModel('/models/dealer.glb', {
    targetHeight: 1.78,
    position: [-0.6, 0, -1.75],
    rotationY: 0,
  });
  if (rouletteDealer3D) {
    if (rouletteDealer?.group) rouletteDealer.group.visible = false;
    scene.add(rouletteDealer3D.group);
    if (rouletteDealer3D.mixer) mixers.push(rouletteDealer3D.mixer);
  }

  // 3) 카지노 바 스툴/의자 배치 (/models/chair.glb)
  const chairSpots = [
    { pos: [-4.5, 0, 1.35], rot: Math.PI }, // 바카라 앞
    { pos: [-5.5, 0, 1.05], rot: Math.PI * 0.85 },
    { pos: [-3.5, 0, 1.05], rot: -Math.PI * 0.85 },
    { pos: [0.3, 0, 1.25], rot: Math.PI },  // 룰렛 앞
    { pos: [4.5, 0, 0.95], rot: Math.PI },  // 슬롯 앞
  ];
  for (const spot of chairSpots) {
    const chair = await loadGLBModel('/models/chair.glb', {
      targetHeight: 0.95,
      position: spot.pos,
      rotationY: spot.rot,
    });
    if (!chair) break; // chair.glb가 없으면 나머지 반복 중단
    scene.add(chair.group);
  }
}

// 2.5D 일러스트 스타일 딜러 스탠디(Sprite) 생성
function createDealer(x, y, z, roleLabel = 'VIP DEALER', accent = '#d4af37') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');

  // 은은한 뒤쪽 골드 아우라
  const aura = ctx.createRadialGradient(256, 360, 40, 256, 360, 220);
  aura.addColorStop(0, 'rgba(212, 175, 55, 0.32)');
  aura.addColorStop(1, 'rgba(212, 175, 55, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, 512, 768);

  // 턱시도 어깨 & 상체
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(96, 680);
  ctx.quadraticCurveTo(110, 400, 175, 365);
  ctx.lineTo(337, 365);
  ctx.quadraticCurveTo(402, 400, 416, 680);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 화이트 셔츠 V존
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(205, 365);
  ctx.lineTo(256, 515);
  ctx.lineTo(307, 365);
  ctx.closePath();
  ctx.fill();

  // 턱시도 라펠(옷깃)
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(195, 365);
  ctx.lineTo(256, 520);
  ctx.lineTo(170, 450);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(317, 365);
  ctx.lineTo(256, 520);
  ctx.lineTo(342, 450);
  ctx.closePath();
  ctx.fill();

  // 나비넥타이
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(256, 396);
  ctx.lineTo(222, 378);
  ctx.lineTo(222, 414);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(256, 396);
  ctx.lineTo(290, 378);
  ctx.lineTo(290, 414);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(256, 396, 8, 0, Math.PI * 2);
  ctx.fill();

  // 목 & 얼굴 (스타일라이즈드 2.5D 쉐이딩)
  ctx.fillStyle = '#d49a6a';
  ctx.fillRect(232, 315, 48, 56);

  ctx.fillStyle = '#e8b88a';
  ctx.beginPath();
  ctx.ellipse(256, 255, 62, 76, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 헤어 스타일
  ctx.fillStyle = '#171717';
  ctx.beginPath();
  ctx.ellipse(256, 212, 68, 52, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(188, 212);
  ctx.quadraticCurveTo(220, 232, 256, 206);
  ctx.quadraticCurveTo(296, 232, 324, 212);
  ctx.lineTo(320, 245);
  ctx.lineTo(192, 245);
  ctx.closePath();
  ctx.fill();

  // 세련된 선글라스 & 미소
  ctx.fillStyle = '#090d16';
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(208, 242, 42, 22, 6);
  ctx.roundRect(262, 242, 42, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(256, 286, 18, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // 하단 2.5D 명찰 배지
  ctx.fillStyle = 'rgba(10, 14, 20, 0.92)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(126, 610, 260, 54, 27);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = 'bold 26px Segoe UI';
  ctx.textAlign = 'center';
  ctx.fillText(roleLabel, 256, 646);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.position.set(x, y + 0.72, z);
  sprite.scale.set(1.25, 1.85, 1);

  return { group: sprite, baseY: y + 0.72 };
}

// 샹들리에 생성
function createChandelier(x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });

  // 천장 지지대
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 12), goldMat);
  rod.position.y = 0.7;
  group.add(rod);

  // 2단 골드 링 + 크리스탈 전구
  [
    { radius: 1.4, count: 10, yOffset: 0 },
    { radius: 0.85, count: 6, yOffset: -0.45 },
  ].forEach(({ radius, count, yOffset }) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.05, 10, 32), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = yOffset;
    group.add(ring);

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), glowMat);
      bulb.position.set(Math.cos(angle) * radius, yOffset + 0.12, Math.sin(angle) * radius);
      group.add(bulb);
    }
  });

  const light = new THREE.PointLight(0xffcb77, 1.4, 13);
  light.position.y = -0.3;
  group.add(light);

  scene.add(group);
}

// 장식 기둥 + 벽등 생성
function createPillar(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const marbleMat = new THREE.MeshStandardMaterial({ color: 0x1e242d, roughness: 0.35, metalness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.88, roughness: 0.22 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.5, 0.95), goldMat);
  base.position.y = 0.25;
  group.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 6.2, 20), marbleMat);
  shaft.position.y = 3.5;
  group.add(shaft);

  [1.4, 5.8].forEach((ry) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 10, 24), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    group.add(ring);
  });

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.4, 0.95), goldMat);
  cap.position.y = 6.8;
  group.add(cap);

  scene.add(group);
}

// VIP 라운지 소파 세트 생성
function createLoungeSet(x, z, rotY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x4c1118, roughness: 0.55 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x24140e, roughness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 });

  // 소파
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 0.95), leatherMat);
  seat.position.set(0, 0.28, 0);
  group.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.75, 0.24), leatherMat);
  back.position.set(0, 0.72, -0.38);
  group.add(back);

  [-1.22, 1.22].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 0.95), leatherMat);
    arm.position.set(ax, 0.48, 0);
    group.add(arm);
  });

  // 커피 테이블
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.8), woodMat);
  tableTop.position.set(0, 0.48, 1.15);
  group.add(tableTop);

  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.45, 16), goldMat);
  tableLeg.position.set(0, 0.22, 1.15);
  group.add(tableLeg);

  // 테이블 위 골드 트레이 & 잔
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 20), goldMat);
  tray.position.set(0, 0.53, 1.15);
  group.add(tray);

  scene.add(group);
}

// 화분 장식 생성
function createPlant(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const potMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.75, roughness: 0.3 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.7 });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.55, 16), potMat);
  pot.position.y = 0.275;
  group.add(pot);

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.85, 6), leafMat);
    leaf.position.set(Math.cos(angle) * 0.16, 0.9, Math.sin(angle) * 0.16);
    leaf.rotation.z = Math.cos(angle) * 0.45;
    leaf.rotation.x = Math.sin(angle) * 0.45;
    group.add(leaf);
  }

  scene.add(group);
}

// VIP 벨벳 로프 차단봉 생성
function createStanchionRow(x, startZ, count, spacing) {
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 });

  for (let i = 0; i < count; i++) {
    const z = startZ + i * spacing;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.05, 16), goldMat);
    base.position.set(x, 0.025, z);
    scene.add(base);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 12), goldMat);
    post.position.set(x, 0.45, z);
    scene.add(post);

    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), goldMat);
    ball.position.set(x, 0.92, z);
    scene.add(ball);

    if (i < count - 1) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, spacing, 8), ropeMat);
      rope.rotation.x = Math.PI / 2;
      rope.position.set(x, 0.78, z + spacing / 2);
      scene.add(rope);
    }
  }
}

// 바 카운터 생성
function createBarCounter(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = Math.PI / 2;

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x26150e, roughness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 });
  const stoolMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.5 });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.05, 0.85), woodMat);
  counter.position.set(0, 0.525, 0);
  group.add(counter);

  const top = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.08, 1.0), goldMat);
  top.position.set(0, 1.08, 0);
  group.add(top);

  // 바 스툴 4개
  [-1.8, -0.6, 0.6, 1.8].forEach((sx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.16, 0.72, 12), goldMat);
    leg.position.set(sx, 0.36, 0.85);
    group.add(leg);
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 16), stoolMat);
    cushion.position.set(sx, 0.75, 0.85);
    group.add(cushion);
  });

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.7),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('VIP BAR', 'COCKTAIL & LOUNGE', '#f5d77f') })
  );
  sign.position.set(0, 2.7, -0.45);
  group.add(sign);

  scene.add(group);
}

function buildHall() {
  // 바닥
  const floorTex = makeFloorTexture();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 28),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      bumpMap: floorTex,
      bumpScale: 0.015,
      roughness: 0.24,
      metalness: 0.28,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // 중앙 레드카펫 러너 + 골드 테두리
  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 16),
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.85 })
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.015, 5.2);
  scene.add(carpet);

  [-1.45, 1.45].forEach((gx) => {
    const trim = new THREE.Mesh(
      new THREE.PlaneGeometry(0.12, 16),
      new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 })
    );
    trim.rotation.x = -Math.PI / 2;
    trim.position.set(gx, 0.018, 5.2);
    scene.add(trim);
  });

  // 4면 벽 + 천장
  // 4면 벽 + 천장 (고급 몰딩 텍스처 적용)
  const wallMat = new THREE.MeshStandardMaterial({
    map: makeWallTexture(),
    roughness: 0.55,
    metalness: 0.15,
  });
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0x0b1210, roughness: 0.7 });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(26, 7.2, 0.4), wallMat);
  backWall.position.set(0, 3.6, -7.2);
  scene.add(backWall);

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(26, 7.2, 0.4), wallMat);
  frontWall.position.set(0, 3.6, 13.5);
  scene.add(frontWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7.2, 22), wallMat);
  leftWall.position.set(-12.5, 3.6, 3.2);
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7.2, 22), wallMat);
  rightWall.position.set(12.5, 3.6, 3.2);
  scene.add(rightWall);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(26, 22), ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 7.0, 3.2);
  scene.add(ceiling);

  // 벽면 골드 몰딩(띠)
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 });
  const backTrim = new THREE.Mesh(new THREE.BoxGeometry(25, 0.12, 0.45), goldMat);
  backTrim.position.set(0, 1.3, -7.15);
  scene.add(backTrim);

  // 메인 네온 사인
  const mainSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 1.7),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('CASH-NO CASINO', 'ROYAL 1ST-PERSON LOUNGE', '#f5d77f') })
  );
  mainSign.position.set(0, 5.7, -6.95);
  scene.add(mainSign);

  // 기둥 배치
  [-9.5, -3.2, 3.2, 9.5].forEach((x) => createPillar(x, -6.2));
  [-11.4, 11.4].forEach((x) => {
    createPillar(x, 0.5);
    createPillar(x, 7.0);
  });

  // 샹들리에 2개
  createChandelier(0, 5.6, -0.5);
  createChandelier(0, 5.6, 6.8);

  // VIP 라운지 소파 & 바 카운터 & 화분 & 벨벳 로프
  createLoungeSet(9.6, 4.8, -Math.PI / 2);
  createLoungeSet(9.6, 9.2, -Math.PI / 2);
  createBarCounter(-10.8, 5.5);

  [
    [-7.8, -5.8],
    [7.8, -5.8],
    [-11.0, 11.2],
    [11.0, 11.2],
    [-2.4, 11.6],
    [2.4, 11.6],
  ].forEach(([px, pz]) => createPlant(px, pz));

  createStanchionRow(-1.9, 4.2, 4, 2.2);
  createStanchionRow(1.9, 4.2, 4, 2.2);
}

function tagInteractable(group, gameCode, label) {
  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.userData = { gameCode, label };
      interactables.push(obj);
    }
  });
}

function buildBaccaratTable() {
  const group = new THREE.Group();
  group.position.set(-4.5, 0, -0.5);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x2a1810, roughness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.85, 24), woodMat);
  base.position.y = 0.425;
  group.add(base);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.9, 0.14, 32), woodMat);
  rim.position.y = 0.88;
  group.add(rim);

  // 실사 펠트 텍스처 적용
  const felt = new THREE.Mesh(
    new THREE.CylinderGeometry(1.65, 1.65, 0.15, 32),
    new THREE.MeshStandardMaterial({ map: makeBaccaratFelt(), roughness: 0.72 })
  );
  felt.position.y = 0.89;
  group.add(felt);

  const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.03, 12, 40), goldMat);
  goldTrim.rotation.x = Math.PI / 2;
  goldTrim.position.y = 0.96;
  group.add(goldTrim);

  const cardMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
  baccaratCards = [];
  [-0.45, -0.15, 0.15, 0.45].forEach((cx) => {
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.015, 0.32), cardMat);
    card.position.set(cx, 0.98, 0.15);
    group.add(card);
    baccaratCards.push(card);
  });

  const chipMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
  for (let i = 0; i < 5; i++) {
    const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.025, 16), chipMat);
    chip.position.set(0.9, 0.98 + i * 0.026, 0.55);
    group.add(chip);
  }

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.7),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('BACCARAT', 'CLICK TO SIT', '#4ade80') })
  );
  sign.position.set(0, 2.35, -0.5);
  group.add(sign);

  // 바카라 딜러 추가 (테이블 뒤쪽 편)
  baccaratDealer = createDealer(0, 0.86, -1.2, 'BACCARAT DEALER', '#4ade80');
  group.add(baccaratDealer.group);

  tagInteractable(group, 'BACCARAT', '바카라 테이블');
  scene.add(group);
}

function buildRouletteTable() {
  const group = new THREE.Group();
  group.position.set(0, 0, -0.6);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x2b1610, roughness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 });

  const table = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 2.0), woodMat);
  table.position.y = 0.45;
  group.add(table);

  // 실사 룰렛 베팅판 펠트 적용
  const felt = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.04, 1.7),
    new THREE.MeshStandardMaterial({ map: makeRouletteFelt(), roughness: 0.72 })
  );
  felt.position.set(0, 0.47, 0);
  group.add(felt);

  rouletteWheel = new THREE.Group();
  rouletteWheel.position.set(-0.6, 1.0, 0);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.16, 32), woodMat);
  rouletteWheel.add(bowl);

  const innerWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.52, 0.18, 24),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.4 })
  );
  rouletteWheel.add(innerWheel);

  const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.3, 16), goldMat);
  turret.position.y = 0.15;
  rouletteWheel.add(turret);

  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.03, 0.03), goldMat);
    spoke.position.y = 0.18;
    spoke.rotation.y = (Math.PI / 4) * i;
    rouletteWheel.add(spoke);
  }

  rouletteBallPivot = new THREE.Group();
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.3, roughness: 0.2 })
  );
  ball.position.set(0.46, 0.14, 0);
  rouletteBallPivot.add(ball);
  rouletteWheel.add(rouletteBallPivot);

  group.add(rouletteWheel);

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.7),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('ROULETTE', 'CLICK TO SIT', '#f87171') })
  );
  sign.position.set(0, 2.35, -0.5);
  group.add(sign);

  // 룰렛 딜러 추가 (테이블 휠 뒤쪽 편)
  rouletteDealer = createDealer(-0.6, 0.86, -1.1, 'ROULETTE DEALER', '#f87171');
  group.add(rouletteDealer.group);

  tagInteractable(group, 'ROULETTE', '룰렛 테이블');
  scene.add(group);
}

function buildSlotMachine() {
  const group = new THREE.Group();
  slotMeshGroup = group;
  group.position.set(4.5, 0, -0.5);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, metalness: 0.5, roughness: 0.35 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 });

  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.1, 1.0), bodyMat);
  cabinet.position.y = 1.05;
  group.add(cabinet);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.8, 0.15), goldMat);
  frame.position.set(0, 1.38, 0.48);
  group.add(frame);

  // 슬롯 머신 전용 Canvas 릴 심볼 텍스처
  function makeSlotReelTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, 128, 512);

    const symbols = ['🍒', '🔔', '💎', '🎰', '7️⃣', '🍋'];
    ctx.font = '54px Segoe UI';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    symbols.forEach((sym, idx) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillText(sym, 64, idx * 85 + 42);
      ctx.strokeStyle = 'rgba(0,0,0,0.1)';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, idx * 85 + 2, 120, 81);
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  slotReels = [];
  const reelTex = makeSlotReelTexture();
  [-0.38, 0, 0.38].forEach((rx) => {
    const reel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.28, 16),
      new THREE.MeshStandardMaterial({ map: reelTex, roughness: 0.3 })
    );
    reel.rotation.z = Math.PI / 2;
    reel.position.set(rx, 1.38, 0.5);
    group.add(reel);
    slotReels.push(reel);
  });

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.65, 12), goldMat);
  arm.position.set(0.82, 1.35, 0.2);
  arm.rotation.z = -0.25;
  group.add(arm);

  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.2 })
  );
  knob.position.set(0.9, 1.66, 0.2);
  group.add(knob);

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.7),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('ROYAL SLOT', 'CLICK TO PLAY', '#facc15') })
  );
  sign.position.set(0, 2.55, 0);
  group.add(sign);

  tagInteractable(group, 'SLOT', '슬롯 머신');
  scene.add(group);
}

// 1인칭 3D 손 빌더


// 착석/이동 제어 API
function sitAt(gameCode) {
  const preset = SEAT_PRESETS[gameCode];
  if (!preset) return;
  isSeated = true;
  isSeatedState.value = true;
  useLookAtTarget = true;
  targetCamPos.copy(preset.camPos);
  targetLookAt.copy(preset.lookAt);
  hoveredGame.value = null;
  if (document.pointerLockElement) {
    document.exitPointerLock();
  }
}

function standUp() {
  isSeated = false;
  isSeatedState.value = false;
  useLookAtTarget = false;
  targetCamPos.copy(standPos);
  yaw = 0;
  pitch = -0.05;
}

function spawnBetChip(gameCode) {
  if (gameCode === 'SLOT') return;
  const basePos =
    gameCode === 'BACCARAT'
      ? new THREE.Vector3(-4.5, 1.0, 0.2)
      : new THREE.Vector3(0.45, 0.96, 0.15);

  const chip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.026, 20),
    new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.6, roughness: 0.25 })
  );
  const stackOffset = (tableBetChips.length % 6) * 0.028;
  chip.position.set(
    basePos.x + (Math.random() - 0.5) * 0.25,
    basePos.y + stackOffset,
    basePos.z + (Math.random() - 0.5) * 0.18
  );
  scene.add(chip);
  tableBetChips.push(chip);

  // 테이블 위 칩은 최대 12개 유지
  if (tableBetChips.length > 12) {
    const old = tableBetChips.shift();
    scene.remove(old);
  }
}

function triggerPlayAnimation(gameCode) {
  spawnBetChip(gameCode);

  if (gameCode === 'SLOT') {
    slotSpinTimer = 1.6;
  } else if (gameCode === 'ROULETTE') {
    rouletteSpinSpeed = 0.28;
  } else if (gameCode === 'BACCARAT') {
    baccaratDealTimer = 1.2;
  }
}

defineExpose({ sitAt, standUp, triggerPlayAnimation });

// 마우스 Raycaster
const raycaster = new THREE.Raycaster();
const centerNdc = new THREE.Vector2(0, 0);

function onPointerLockChange() {
  isPointerLocked.value = document.pointerLockElement === renderer?.domElement;
  if (!isPointerLocked.value) {
    hoveredGame.value = null;
  }
}

function onCanvasClick() {
  if (isSeated) return;
  if (!isPointerLocked.value) {
    renderer.domElement.requestPointerLock();
    return;
  }
  if (hoveredGame.value) {
    emit('select-table', hoveredGame.value.gameCode);
  }
}

function onMouseMove(e) {
  if (!isPointerLocked.value || isSeated) return;
  yaw -= e.movementX * 0.0022;
  pitch = Math.max(-0.65, Math.min(0.55, pitch - e.movementY * 0.0022));
}

function onKeyDown(e) {
  keys[e.code] = true;
}
function onKeyUp(e) {
  keys[e.code] = false;
}
function onResize() {
  if (!containerRef.value) return;
  camera.aspect = containerRef.value.clientWidth / containerRef.value.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(containerRef.value.clientWidth, containerRef.value.clientHeight);
  if (composer) composer.setSize(containerRef.value.clientWidth, containerRef.value.clientHeight);
}

onMounted(() => {
  const el = containerRef.value;
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040609);
  scene.fog = new THREE.FogExp2(0x040609, 0.048);

  camera = new THREE.PerspectiveCamera(65, el.clientWidth / el.clientHeight, 0.1, 100);
  camera.position.copy(standPos);

  // 1) renderer 생성 및 그림자 활성화
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(el.clientWidth, el.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.72;
  el.appendChild(renderer.domElement);

  // PBR 환경 반사 (금속만 살짝 반짝이도록 강도 축소)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.25;

  // 2.5D 글로우(Bloom) 포스트 프로세싱
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(el.clientWidth, el.clientHeight),
    0.32,
    0.55,
    0.78
  );
  composer.addPass(bloomPass);

  // 기본 환경광 최소화 (어두운 도박장 무드)
  scene.add(new THREE.HemisphereLight(0xffe0a3, 0x090d0b, 0.25));
  scene.add(new THREE.AmbientLight(0xffd28a, 0.12));

  // 2) 테이블 집중 스포트라이트 + 빛기둥
  createTableSpotlight(-4.5, -0.5, 0xffd79a); // 바카라
  createTableSpotlight(0, -0.6, 0xffd79a);    // 룰렛
  createTableSpotlight(4.5, -0.5, 0xffe4a1);  // 슬롯

  buildHall();
  buildBaccaratTable();
  buildRouletteTable();
  buildSlotMachine();
  buildJackpotBanner();
  buildDustParticles();
  buildCenterPodiumAndWheel(); // 3) 중앙 포디움 & 럭키 휠
  loadCustomModels();

  // 전체 메시 그림자 일괄 적용
  scene.traverse((obj) => {
    if (obj.isMesh && !obj.userData?.noShadow) {
      if (obj.geometry?.type === 'PlaneGeometry') {
        obj.receiveShadow = true;
      } else {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    }
  });

  const dom = renderer.domElement;
  dom.addEventListener('click', onCanvasClick);
  document.addEventListener('pointerlockchange', onPointerLockChange);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('resize', onResize);

  const clock = new THREE.Clock();

  function animate() {
    animId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);

    // 잭팟 숫자 카운트 증가 연출
    jackpotTimer += dt;
    if (jackpotTimer >= 0.8) {
      jackpotTimer = 0;
      jackpotAmount += Math.floor(Math.random() * 50) + 10;
      updateJackpotTexture(jackpotAmount);
    }

    // 샹들리에 파티클 하강 효과
    if (dustParticles) {
      const positions = dustParticles.geometry.attributes.position.array;
      for (let i = 1; i < positions.length; i += 3) {
        positions[i] -= dt * 0.15;
        if (positions[i] < 0.2) {
          positions[i] = Math.random() * 4.5 + 2.0;
        }
      }
      dustParticles.geometry.attributes.position.needsUpdate = true;
    }

    if (!isSeated) {
      const moveSpeed = 5.0 * dt;
      const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));

      if (keys.KeyW || keys.ArrowUp) standPos.addScaledVector(forward, moveSpeed);
      if (keys.KeyS || keys.ArrowDown) standPos.addScaledVector(forward, -moveSpeed);
      if (keys.KeyA || keys.ArrowLeft) standPos.addScaledVector(right, -moveSpeed);
      if (keys.KeyD || keys.ArrowRight) standPos.addScaledVector(right, moveSpeed);

      standPos.x = Math.max(-9.2, Math.min(8.2, standPos.x));
      standPos.z = Math.max(1.8, Math.min(11.8, standPos.z));

      camera.position.lerp(standPos, 0.16);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

      if (isPointerLocked.value) {
        raycaster.setFromCamera(centerNdc, camera);
        const hits = raycaster.intersectObjects(interactables, false);
        if (hits.length > 0 && hits[0].distance < 10) {
          hoveredGame.value = hits[0].object.userData;
        } else {
          hoveredGame.value = null;
        }
      }
    } else if (useLookAtTarget) {
      camera.position.lerp(targetCamPos, 0.1);
      camera.lookAt(targetLookAt);
    }

    if (rouletteWheel) {
      rouletteWheel.rotation.y += rouletteSpinSpeed;
      rouletteBallPivot.rotation.y -= rouletteSpinSpeed * 2.4;
      if (rouletteSpinSpeed > 0.015) {
        rouletteSpinSpeed = Math.max(0.015, rouletteSpinSpeed - dt * 0.14);
      }
    }

    if (slotSpinTimer > 0) {
      slotSpinTimer -= dt;
      slotReels.forEach((reel, idx) => {
        reel.rotation.x += (16 + idx * 4) * dt;
      });
    }

    if (baccaratDealTimer > 0) {
      baccaratDealTimer -= dt;
      const lift = Math.sin((baccaratDealTimer / 1.2) * Math.PI) * 0.18;
      baccaratCards.forEach((card, idx) => {
        card.position.y = 0.98 + lift * (idx % 2 === 0 ? 1 : 0.7);
      });
    }

    // 2.5D 딜러 스탠디 호흡 & 베팅 반응 모션
    const time = clock.getElapsedTime();
    if (baccaratDealer?.group) {
      const activeBoost = baccaratDealTimer > 0 ? Math.sin(time * 14) * 0.04 : 0;
      baccaratDealer.group.position.y = baccaratDealer.baseY + Math.sin(time * 2) * 0.025 + activeBoost;
    }
    if (rouletteDealer?.group) {
      const activeBoost = rouletteSpinSpeed > 0.05 ? Math.sin(time * 14) * 0.04 : 0;
      rouletteDealer.group.position.y = rouletteDealer.baseY + Math.sin(time * 2 + 1) * 0.025 + activeBoost;
    }

    // 4) 중앙 럭키 휠 & 포디움 링 회전
    if (luckyWheelMesh) luckyWheelMesh.rotation.y += dt * 0.35;
    if (podiumRing) podiumRing.rotation.z -= dt * 0.4;

    mixers.forEach((m) => m.update(dt));
    
    composer.render();
  }
  animate();
});

onBeforeUnmount(() => {
  cancelAnimationFrame(animId);
  document.removeEventListener('pointerlockchange', onPointerLockChange);
  window.removeEventListener('mousemove', onMouseMove);
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('resize', onResize);
  if (renderer) {
    renderer.dispose();
  }
});
</script>

<template>
  <div class="scene-wrapper">
    <div ref="containerRef" class="canvas-container"></div>
    <FirstPersonHands25D
      :isWalking="isWalkingState"
      :isTossing="isTossingState"
      :isSeated="isSeatedState"
    />

    <!-- 1인칭 중앙 조준점 -->
    <div v-if="isPointerLocked && !isSeatedState" class="crosshair" :class="{ active: !!hoveredGame }"></div>

    <!-- 시점 잠금 해제 안내 -->
    <div v-if="!isPointerLocked && !isSeatedState" class="lock-hint">
      화면을 클릭하면 <strong>1인칭 자유 시점</strong>이 시작됩니다 (ESC: 커서 해제)
    </div>

    <!-- 테이블 조준 시 시뮬레이터 스타일 안내 -->
    <div v-if="hoveredGame && isPointerLocked" class="hover-prompt">
      <span class="key-badge">CLICK</span>
      <span class="prompt-text"><strong>{{ hoveredGame.label }}</strong> 착석 및 베팅</span>
    </div>
  </div>
</template>

<style scoped>
.scene-wrapper {
  position: fixed;
  inset: 0;
  z-index: 1;
}
.canvas-container {
  width: 100%;
  height: 100%;
}
.crosshair {
  position: fixed;
  top: 50%;
  left: 50%;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.75);
  border: 1px solid rgba(0, 0, 0, 0.6);
  transform: translate(-50%, -50%);
  pointer-events: none;
  z-index: 25;
  transition: transform 0.12s, background 0.12s;
}
.crosshair.active {
  transform: translate(-50%, -50%) scale(1.7);
  background: #f5d77f;
}
.lock-hint {
  position: fixed;
  top: 84px;
  left: 50%;
  transform: translateX(-50%);
  padding: 9px 18px;
  border-radius: 999px;
  background: rgba(10, 14, 19, 0.85);
  border: 1px solid rgba(212, 175, 55, 0.45);
  color: #e2e8f0;
  font-size: 13px;
  pointer-events: none;
  z-index: 20;
}
.lock-hint strong {
  color: #f5d77f;
}
.hover-prompt {
  position: fixed;
  top: 56%;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 18px;
  border-radius: 10px;
  background: rgba(10, 14, 20, 0.9);
  border: 1px solid rgba(212, 175, 55, 0.7);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6);
  color: #f8fafc;
  font-size: 14px;
  pointer-events: none;
  z-index: 25;
}
.key-badge {
  padding: 3px 8px;
  border-radius: 6px;
  background: #f5d77f;
  color: #0f172a;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 0.5px;
}
.prompt-text strong {
  color: #f5d77f;
}
</style>