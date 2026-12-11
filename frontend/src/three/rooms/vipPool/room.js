import { buildVipPoolInterior } from './interior.js';

export const vipPoolRoom = {
  id: 'vip-pool-room',
  bannerName: 'VIP INDOOR POOL · 프라이빗 실내 수영장',
  size: { width: 30, height: 7.5, depth: 38 },
  theme: {
    floorColor: 0x161922,   // 어두운 다크 슬레이트 데크
    wallColor: 0x0d1018,    // 딥 나이트 네이비-블랙 벽면
    ceilingColor: 0x07080d, // 밤하늘 느낌의 딥 블랙 천장
    accentColor: 0x3b82f6,  // 네온 블루 포인트
  },
  spawnPos: [0, 1.7, 13.4],
  spawnRotY: 0,

  // 확장된 수조 영역 (14m x 22m, 중심 0, -1.5)
  waterZone: { minX: -7.0, maxX: 7.0, minZ: -12.5, maxZ: 9.5, waterY: 0.07 },

  models: [

    {
      file: 'DJ부스.glb',
      pos: [0, 0, -15.6],
      rotY: 0,
      targetHeight: 3.6,
      snapBottomY: 0,
    },
    {
      file: '스피커.glb',
      pos: [-4.6, 0, -15.2],
      rotY: 0.2,
      targetHeight: 2.8,
      snapBottomY: 0,
    },
    {
      file: '스피커.glb',
      pos: [4.6, 0, -15.2],
      rotY: -0.2,
      targetHeight: 2.8,
      snapBottomY: 0,
    },
    {
      file: '네온장식.glb',
      pos: [0, 3.6, -18.6],
      rotY: 0,
      targetHeight: 2.6,
    },

    // 2. 스테이지 + 스피커 양옆: 백댄서 (섹시댄스.fbx 적용)
    {
      file: '백댄서.glb', // 기존 '댄스리깅.fbx'에서 변경
      anim: { type: 'dance', loop: true },
      pos: [-2.8, 0, -14.2],
      rotY: -Math.PI / 2 + 0.15,
      targetHeight: 1.72,
      snapBottomY: 0,
    },
    {
      file: '백댄서.glb', // 기존 '댄스리깅.fbx'에서 변경
      anim: { type: 'dance', loop: true },
      pos: [2.8, 0, -14.2],
      rotY: -Math.PI / 2 + 0.15,
      targetHeight: 1.72,
      snapBottomY: 0,
    },


    // 3. 북동·우측 데크: 카지노바 + 바스툴 + 칵테일 잔
    {
      file: '카지노바.glb',
      pos: [10.8, 0, -13.5],
      rotY: -Math.PI / 3,
      targetHeight: 2.2,
      snapBottomY: 0,
    },
    {
      file: '바스툴.glb',
      pos: [9.3, 0, -12.3],
      rotY: Math.PI / 6,
      targetHeight: 0.85,
      snapBottomY: 0,
    },
    {
      file: '바스툴.glb',
      pos: [10.4, 0, -11.6],
      rotY: Math.PI / 6,
      targetHeight: 0.85,
      snapBottomY: 0,
    },
    {
      file: '바스툴.glb',
      pos: [11.5, 0, -10.9],
      rotY: Math.PI / 6,
      targetHeight: 0.85,
      snapBottomY: 0,
    },
    {
      file: '체리칵테일.glb',
      pos: [10.1, 1.05, -13.0],
      rotY: 0.4,
      targetHeight: 0.28,
    },
    {
      file: '피치칵테일.glb',
      pos: [11.0, 1.05, -12.4],
      rotY: -0.5,
      targetHeight: 0.28,
    },
    // 1. 4개 코너 대형 야자수 (기존 3.4 -> 4.8)
    { file: '야자수.glb', pos: [-12.8, 0, -13.2], rotY: 0.4, targetHeight: 4.8, snapBottomY: 0, noCastShadow: true },
    { file: '야자수.glb', pos: [-12.8, 0, 10.8], rotY: 1.8, targetHeight: 4.8, snapBottomY: 0, noCastShadow: true },
    { file: '야자수.glb', pos: [12.8, 0, -13.2], rotY: 2.6, targetHeight: 4.8, snapBottomY: 0, noCastShadow: true },
    { file: '야자수.glb', pos: [12.8, 0, 10.8], rotY: 0.9, targetHeight: 4.8, snapBottomY: 0, noCastShadow: true },

    // 2. 좌측 데크 선베드 4개 + 파라솔 2개 (크기 상향)
    { file: '선베드.glb', pos: [-11.5, 0, -8.5], rotY: Math.PI / 2, targetHeight: 1.05, snapBottomY: 0 },
    { file: '선베드.glb', pos: [-11.5, 0, -4.0], rotY: Math.PI / 2, targetHeight: 1.05, snapBottomY: 0 },
    { file: '선베드.glb', pos: [-11.5, 0, 0.5], rotY: Math.PI / 2, targetHeight: 1.05, snapBottomY: 0 },
    { file: '선베드.glb', pos: [-11.5, 0, 5.0], rotY: Math.PI / 2, targetHeight: 1.05, snapBottomY: 0 },
    { file: '파라솔.glb', pos: [-11.8, 0, -6.2], rotY: 0, targetHeight: 3.6, snapBottomY: 0, noCastShadow: true },
    { file: '파라솔.glb', pos: [-11.8, 0, 2.8], rotY: 0.5, targetHeight: 3.6, snapBottomY: 0, noCastShadow: true },

    // 3. 우측 데크: 자쿠지 + 단체선베드 + 파라솔 (크기 상향)
    { file: '자쿠지.glb', pos: [11.6, 0, -6.8], rotY: -Math.PI / 2, targetHeight: 1.45, snapBottomY: 0 },
    { file: '단체선베드.glb', pos: [11.5, 0, 2.5], rotY: -Math.PI / 2, targetHeight: 1.45, snapBottomY: 0 },
    { file: '파라솔.glb', pos: [12.0, 0, 6.8], rotY: 1.2, targetHeight: 3.6, snapBottomY: 0, noCastShadow: true },

    // 4. 수면 위 튜브 & 수영객 (크기 대폭 상향)
    { file: '수영장튜브.glb', pos: [3.6, 0, 5.2], rotY: 0.6, targetHeight: 0.9, snapBottomY: 0.02, anim: { type: 'spin', speed: 0.15 } },
    { file: '튜브타는남자.glb', pos: [-2.4, 0, -5.2], rotY: 0.8, targetHeight: 1.45, snapBottomY: -0.05, anim: { type: 'idle' } },
    { file: '튜브타는여자.glb', pos: [3.4, 0, -1.5], rotY: -0.9, targetHeight: 1.45, snapBottomY: -0.05, anim: { type: 'idle' } },
    { file: '수영장안의여자들.glb', pos: [0.0, 0, -8.5], rotY: 0.2, targetHeight: 1.85, snapBottomY: -0.35, anim: { type: 'idle' } },

    // 5. 물 밖 데크 NPC — 댄스 FBX(또는 리듬 댄스 폴백) 적용
    { file: '검정비키니여자.glb', pos: [-9.2, 0, -1.8], rotY: Math.PI / 2, targetHeight: 1.85, snapBottomY: 0, anim: { type: 'dance', fbx: '댄스리깅.fbx' } },
    { file: '빨간비키니여자.glb', pos: [9.6, 0, -9.8], rotY: -Math.PI / 3, targetHeight: 1.85, snapBottomY: 0, anim: { type: 'dance', fbx: '댄스리깅.fbx' } },
    { file: '라이프가드.glb', pos: [9.2, 0, 8.2], rotY: -2.4, targetHeight: 1.95, snapBottomY: 0, anim: { type: 'dance', fbx: '춤추기.fbx' } },
    { file: '수영장가드.glb', pos: [-6.5, 0, 12.2], rotY: 0.4, targetHeight: 1.95, snapBottomY: 0, anim: { type: 'dance', fbx: '댄스리깅.fbx' } },
    {
      file: '수영장직원.glb',
      pos: [9.2, 0, -1.5],
      rotY: 0,
      targetHeight: 1.9,
      snapBottomY: 0,
      anim: { type: 'patrol', points: [[9.2, -9.5], [9.2, 6.5]], speed: 0.9 },
    },
    { file: '앉아있는비키니여자.glb', pos: [-11.5, 0, 5.0], rotY: Math.PI / 2, targetHeight: 1.3, snapBottomY: 0.3, anim: { type: 'idle' } },
  ],

  interactables: [
    { id: 'vip-lounge-room', type: 'portal', name: 'VIP 라운지로 돌아가기', pos: [0, 0, 15.0], radius: 2.6 },
    { id: 'pool-jacuzzi', type: 'vending', name: 'VIP 월풀 자쿠지 즐기기', pos: [11.6, 0, -6.8], radius: 2.8 },
  ],

  seats: [
    { id: 'pool-bed-1', type: 'seat', pose: 'lay', name: '풀사이드 선베드 #1', pos: [-11.5, 0, -8.5], sitPos: [-11.5, 1.05, -8.5], lookAt: [0, 0.9, -8.5], radius: 2.0 },
    { id: 'pool-bed-2', type: 'seat', pose: 'lay', name: '풀사이드 선베드 #2', pos: [-11.5, 0, -4.0], sitPos: [-11.5, 1.05, -4.0], lookAt: [0, 0.9, -4.0], radius: 2.0 },
    { id: 'pool-bed-3', type: 'seat', pose: 'lay', name: '풀사이드 선베드 #3', pos: [-11.5, 0, 0.5], sitPos: [-11.5, 1.05, 0.5], lookAt: [0, 0.9, 0.5], radius: 2.0 },
  ],

  lights: [
    // 천장 메인 조명 대폭 축소 (어두운 나이트 무드 베이스)
    { type: 'point', color: 0x60a5fa, intensity: 28, distance: 34, pos: [0, 6.6, -1.5], castShadow: true },
    // 수조 내부 은은한 딥 블루 + 웜 골드 수중 반사광
    { type: 'point', color: 0x2563eb, intensity: 26, distance: 18, pos: [0, 0.9, -6.5] },
    { type: 'point', color: 0x38bdf8, intensity: 22, distance: 18, pos: [0, 0.9, 4.5] },
    // 좌측 선베드 데크: 고급스러운 웜 앰버 무드등
    { type: 'point', color: 0xf59e0b, intensity: 22, distance: 16, pos: [-11.0, 3.2, -1.5] },
    // 우측 자쿠지·라운지: 사진 속 바(Bar) 느낌의 네온 퍼플 무드등
    { type: 'point', color: 0x8b5cf6, intensity: 30, distance: 18, pos: [11.6, 3.4, -4.5] },
    { type: 'point', color: 0xa855f7, intensity: 24, distance: 16, pos: [11.2, 3.2, 4.5] },
  ],
  buildInterior: buildVipPoolInterior,

  
};

