import { buildVipPoolInterior } from './interior.js';

export const vipPoolRoom = {
  id: 'vip-pool-room',
  bannerName: 'VIP INDOOR POOL · 프라이빗 실내 수영장',
  size: { width: 34, height: 8.0, depth: 44 },
  theme: {
    floorColor: 0x161922,   // 어두운 다크 슬레이트 데크
    wallColor: 0x0d1018,    // 딥 나이트 네이비-블랙 벽면
    ceilingColor: 0x07080d, // 밤하늘 느낌의 딥 블랙 천장
    accentColor: 0x3b82f6,  // 네온 블루 포인트
  },
  spawnPos: [0, 1.7, 15.2],
  spawnRotY: 0,

  // 확장된 중앙 수조 영역 (16m x 26m, 중심 0, -1.0)
  // interior.js 수조 기준(poolX: 0, poolW: 16 -> -8~8 / poolZ: -1.0, poolD: 26 -> -14~12)과 1:1 일치
  waterZone: { minX: -7.0, maxX: 7.0, minZ: -12.5, maxZ: 9.5, waterY: 0.07 },
  models: [
    // 1. 안쪽으로 이동한 스테이지 (DJ 부스 + 스피커 + 네온장식)
    {
      file: 'DJ부스.glb',
      pos: [0, 0, -18.6],
      rotY: 0,
      targetHeight: 3.8,
      snapBottomY: 0,
    },
    {
      file: '스피커.glb',
      pos: [-5.2, 0, -18.0],
      rotY: 0.2,
      targetHeight: 2.9,
      snapBottomY: 0,
    },
    {
      file: '스피커.glb',
      pos: [5.2, 0, -18.0],
      rotY: -0.2,
      targetHeight: 2.9,
      snapBottomY: 0,
    },
    {
      file: '네온장식.glb',
      pos: [0, 4.2, -20.8],
      rotY: 0,
      targetHeight: 2.8,
    },

    // 2. 기존 스테이지 백댄서 2명 + DJ 스테이지 위 백댄서 2명 추가
    {
      file: '백댄서.glb',
      anim: { type: 'dance', loop: true },
      pos: [-2.8, 0, -17.2],
      rotY: -Math.PI / 2 + 0.15,
      targetHeight: 1.72,
      snapBottomY: 0,
    },
    {
      file: '백댄서.glb',
      anim: { type: 'dance', loop: true },
      pos: [2.8, 0, -17.2],
      rotY: -Math.PI / 2 + 0.15,
      targetHeight: 1.72,
      snapBottomY: 0,
    },
    {
      file: '백댄서.glb',
      anim: { type: 'dance', loop: true },
      pos: [-1.8, 0.28, -18.3],
      rotY: 0.1,
      targetHeight: 1.72,
      snapBottomY: 0.28,
    },
    {
      file: '백댄서.glb',
      anim: { type: 'dance', loop: true },
      pos: [1.8, 0.28, -18.3],
      rotY: -0.1,
      targetHeight: 1.72,
      snapBottomY: 0.28,
    },

    // 2-1. 스테이지 좌측 bluebikini + 스테이지 우측 bluebikini 복사 배치(기존 검은색 비키니 대체) + navybikini
    {
      file: 'bluebikini.glb',
      pos: [-4.1, 0, -16.8],
      rotY: 0.15,
      targetHeight: 1.75,
      snapBottomY: 0,
      anim: { type: 'dance', loop: true },
    },
    {
      file: 'bluebikini.glb',
      pos: [4.1, 0, -16.8],
      rotY: -0.15,
      targetHeight: 1.75,
      snapBottomY: 0,
      anim: { type: 'dance', loop: true },
    },
    {
      file: 'navybikini.glb',
      pos: [5.6, 0, -16.4],
      rotY: -0.25,
      targetHeight: 1.75,
      snapBottomY: 0,
      anim: { type: 'dance', loop: true },
    },

    // 3. 문 왼쪽 & 문 양쪽 가드 + 추가 인원
    {
      file: 'blackpoolman.glb',
      pos: [-3.2, 0, 17.6],
      rotY: Math.PI,
      targetHeight: 1.85,
      snapBottomY: 0,
      anim: { type: 'idle' },
    },
    {
      file: 'guard.glb',
      pos: [-5.4, 0, 17.8],
      rotY: Math.PI,
      targetHeight: 1.95,
      snapBottomY: 0,
      anim: { type: 'idle' },
    },
    {
      file: 'guard.glb',
      pos: [5.4, 0, 17.8],
      rotY: Math.PI,
      targetHeight: 1.95,
      snapBottomY: 0,
      anim: { type: 'idle' },
    },
    {
      file: 'blackpoolman.glb',
      pos: [3.2, 0, 17.6],
      rotY: Math.PI,
      targetHeight: 1.85,
      snapBottomY: 0,
      anim: { type: 'idle' },
    },

    // 4. 북동·우측 데크 카지노바 + 바스툴 + 칵테일 잔 (가구 유지)
    {
      file: '카지노바.glb',
      pos: [12.4, 0, -14.8],
      rotY: -Math.PI / 3,
      targetHeight: 2.2,
      snapBottomY: 0,
    },
    {
      file: '바스툴.glb',
      pos: [10.8, 0, -13.6],
      rotY: Math.PI / 6,
      targetHeight: 0.85,
      snapBottomY: 0,
    },
    {
      file: '바스툴.glb',
      pos: [11.9, 0, -12.9],
      rotY: Math.PI / 6,
      targetHeight: 0.85,
      snapBottomY: 0,
    },
    {
      file: '바스툴.glb',
      pos: [13.0, 0, -12.2],
      rotY: Math.PI / 6,
      targetHeight: 0.85,
      snapBottomY: 0,
    },
    {
      file: '체리칵테일.glb',
      pos: [11.7, 1.05, -14.3],
      rotY: 0.4,
      targetHeight: 0.28,
    },
    {
      file: '피치칵테일.glb',
      pos: [12.6, 1.05, -13.7],
      rotY: -0.5,
      targetHeight: 0.28,
    },

    // 5. 4개 코너 대형 야자수 (가구 유지)
    { file: '야자수.glb', pos: [-14.6, 0, -16.5], rotY: 0.4, targetHeight: 5.0, snapBottomY: 0, noCastShadow: true },
    { file: '야자수.glb', pos: [-14.6, 0, 14.5], rotY: 1.8, targetHeight: 5.0, snapBottomY: 0, noCastShadow: true },
    { file: '야자수.glb', pos: [14.6, 0, -16.5], rotY: 2.6, targetHeight: 5.0, snapBottomY: 0, noCastShadow: true },
    { file: '야자수.glb', pos: [14.6, 0, 14.5], rotY: 0.9, targetHeight: 5.0, snapBottomY: 0, noCastShadow: true },

    // 6. 좌측 데크 선베드/파라솔 (가구 유지) + 다수 인물 배치
    { file: '선베드.glb', pos: [-11.2, 0, -9.5], rotY: Math.PI / 2, targetHeight: 1.05, snapBottomY: 0 },
    { file: '선베드.glb', pos: [-11.2, 0, -5.0], rotY: Math.PI / 2, targetHeight: 1.05, snapBottomY: 0 },
    { file: '선베드.glb', pos: [-11.2, 0, 2.5], rotY: Math.PI / 2, targetHeight: 1.05, snapBottomY: 0 },
    { file: '선베드.glb', pos: [-11.2, 0, 9.5], rotY: Math.PI / 2, targetHeight: 1.05, snapBottomY: 0 },
    { file: '파라솔.glb', pos: [-12.2, 0, -7.2], rotY: 0, targetHeight: 3.6, snapBottomY: 0, noCastShadow: true },
    { file: '파라솔.glb', pos: [-12.2, 0, 5.8], rotY: 0.5, targetHeight: 3.6, snapBottomY: 0, noCastShadow: true },

   { file: 'blackbikini.glb', pos: [-9.5, 0, -9.2], rotY: Math.PI / 2, targetHeight: 1.8, snapBottomY: 0, anim: { type: 'dance', loop: true } },
    { file: 'blackbikini.glb', pos: [-9.5, 0, 1.2], rotY: Math.PI / 2, targetHeight: 1.8, snapBottomY: 0, anim: { type: 'dance', loop: true } },
    { file: 'bluebikini.glb', pos: [-13.5, 0, -11.5], rotY: Math.PI / 2, targetHeight: 1.78, snapBottomY: 0, anim: { type: 'dance', loop: true } },
    { file: 'navybikini.glb', pos: [-9.5, 0, -4.5], rotY: Math.PI / 2, targetHeight: 1.78, snapBottomY: 0, anim: { type: 'dance', loop: true } },
    { file: 'richman.glb', pos: [-13.5, 0, -1.2], rotY: Math.PI / 2, targetHeight: 1.85, snapBottomY: 0, anim: { type: 'idle' } },
    { file: 'richman.glb', pos: [-9.5, 0, 8.2], rotY: Math.PI / 2, targetHeight: 1.85, snapBottomY: 0, anim: { type: 'idle' } },
    { file: 'oldman.glb', pos: [-13.5, 0, 2.5], rotY: Math.PI / 2, targetHeight: 1.78, snapBottomY: 0, anim: { type: 'idle' } },
    { file: 'oldman.glb', pos: [-13.5, 0, 10.5], rotY: Math.PI / 2, targetHeight: 1.78, snapBottomY: 0, anim: { type: 'idle' } },
    { file: '앉아있는비키니여자.glb', pos: [-11.2, 5.5, 2], rotY: Math.PI / 2, targetHeight: 1.3, snapBottomY: 0.3, anim: { type: 'idle' } },
    { file: '앉아있는비키니여자.glb', pos: [-11.2, 1, -5.0], rotY: Math.PI / 2, targetHeight: 1.3, snapBottomY: 0.3, anim: { type: 'idle' } },

    // 7. 우측 데크 자쿠지/단체선베드/파라솔 (가구 유지) + 다수 인물 배치
    { file: '자쿠지.glb', pos: [12.4, 0, -8.5], rotY: -Math.PI / 2, targetHeight: 1.45, snapBottomY: 0 },
    { file: '단체선베드.glb', pos: [12.4, 0, 4.0], rotY: -Math.PI / 2, targetHeight: 1.45, snapBottomY: 0 },
    { file: '파라솔.glb', pos: [12.8, 0, 8.8], rotY: 1.2, targetHeight: 3.6, snapBottomY: 0, noCastShadow: true },

    { file: 'redbikinigirl.glb', pos: [10.0, 0, -2.5], rotY: -Math.PI / 2, targetHeight: 1.8, snapBottomY: 0, anim: { type: 'dance', loop: true } },
    { file: 'redbikinigirl.glb', pos: [10.0, 0, 6.2], rotY: -Math.PI / 2, targetHeight: 1.8, snapBottomY: 0, anim: { type: 'dance', loop: true } },
    { file: 'bluebikini.glb', pos: [10.0, 0, -6.2], rotY: -Math.PI / 2, targetHeight: 1.78, snapBottomY: 0, anim: { type: 'dance', loop: true } },
    { file: 'navybikini.glb', pos: [13.5, 0, 12.2], rotY: -Math.PI / 2, targetHeight: 1.78, snapBottomY: 0, anim: { type: 'dance', loop: true } },
    {
      file: 'poolstaff.glb',
      pos: [10.2, 0, 0.5],
      rotY: -Math.PI / 2,
      targetHeight: 1.88,
      snapBottomY: 0,
      anim: { type: 'patrol', points: [[10.2, -5.5], [10.2, 5.5]], speed: 0.9 },
    },
    {
      file: 'poolstaff.glb',
      pos: [9.6, 0, -4.5],
      rotY: 0,
      targetHeight: 1.9,
      snapBottomY: 0,
      anim: { type: 'patrol', points: [[9.6, -10.5], [9.6, 8.0]], speed: 0.9 },
    },

    // 8. 확장된 수조 위 튜브 & 다수 수영객 배치
    { file: '수영장튜브.glb', pos: [4.2, 0, 6.2], rotY: 0.6, targetHeight: 0.95, snapBottomY: 0.02, anim: { type: 'spin', speed: 0.15 } },
    { file: '수영장튜브.glb', pos: [-4.5, 0, 2.5], rotY: -0.5, targetHeight: 0.95, snapBottomY: 0.02, anim: { type: 'spin', speed: 0.15 } },
    { file: '튜브타는남자.glb', pos: [-2.8, 0, -6.0], rotY: 0.8, targetHeight: 1.45, snapBottomY: -0.05, anim: { type: 'idle' } },
    { file: '튜브타는남자.glb', pos: [4.6, 0, -7.2], rotY: -0.6, targetHeight: 1.45, snapBottomY: -0.05, anim: { type: 'idle' } },
    { file: '튜브타는여자.glb', pos: [3.8, 0, -1.8], rotY: -0.9, targetHeight: 1.45, snapBottomY: -0.05, anim: { type: 'idle' } },
    { file: '튜브타는여자.glb', pos: [-4.2, 0, -1.2], rotY: 0.7, targetHeight: 1.45, snapBottomY: -0.05, anim: { type: 'idle' } },
    { file: '수영장안의여자들.glb', pos: [0.0, 0, -9.5], rotY: 0.2, targetHeight: 1.85, snapBottomY: -0.35, anim: { type: 'idle' } },
    { file: '수영장안의여자들.glb', pos: [-1.5, 0, 4.8], rotY: -0.3, targetHeight: 1.85, snapBottomY: -0.35, anim: { type: 'idle' } },

    // 9. 기존 데크/수영장 NPC 및 추가 인원 배치
    { file: '검정비키니여자.glb', pos: [-9.8, 0, -2.5], rotY: Math.PI / 2, targetHeight: 1.85, snapBottomY: 0, anim: { type: 'idle' } },
    { file: '빨간비키니여자.glb', pos: [10.2, 0, -11.2], rotY: -Math.PI / 3, targetHeight: 1.85, snapBottomY: 0, anim: { type: 'idle' } },
    { file: '빨간비키니여자.glb', pos: [-9.8, 0, 11.2], rotY: Math.PI / 2, targetHeight: 1.85, snapBottomY: 0, anim: { type: 'idle' } },
    { file: '라이프가드.glb', pos: [9.8, 0, 9.5], rotY: -2.4, targetHeight: 1.95, snapBottomY: 0, anim: { type: 'idle' } },
    { file: '라이프가드.glb', pos: [-9.4, 0, -11.5], rotY: 0.7, targetHeight: 1.95, snapBottomY: 0, anim: { type: 'idle' } },
    { file: '수영장가드.glb', pos: [-7.2, 0, 14.2], rotY: 0.4, targetHeight: 1.95, snapBottomY: 0, anim: { type: 'idle' } },
    { file: '수영장가드.glb', pos: [7.2, 0, 14.2], rotY: -0.4, targetHeight: 1.95, snapBottomY: 0, anim: { type: 'idle' } },
    { file: '백댄서.glb', pos: [-9.5, 0, 0.2], rotY: Math.PI / 2, targetHeight: 1.72, snapBottomY: 0, anim: { type: 'dance', loop: true } },
    { file: '백댄서.glb', pos: [9.5, 0, -0.5], rotY: -Math.PI / 2, targetHeight: 1.72, snapBottomY: 0, anim: { type: 'dance', loop: true } },

    // room.js — 공연장 및 칵테일바 크기 확대 예시
    // 스테이지 (DJ 부스 + 스피커 + 네온장식)
    { file: 'DJ부스.glb', pos: [0, 0, -18.8], rotY: 0, targetHeight: 4.8, snapBottomY: 0 },
    { file: '스피커.glb', pos: [-6.2, 0, -18.2], rotY: 0.2, targetHeight: 3.7, snapBottomY: 0 },
    { file: '스피커.glb', pos: [6.2, 0, -18.2], rotY: -0.2, targetHeight: 3.7, snapBottomY: 0 },
    { file: '네온장식.glb', pos: [0, 4.8, -21.0], rotY: 0, targetHeight: 3.4 },

    // 칵테일바 (카지노바 + 바스툴 + 칵테일 잔)
    { file: '카지노바.glb', pos: [12.4, 0, -14.8], rotY: -Math.PI / 3, targetHeight: 3.0, snapBottomY: 0 },
    { file: '바스툴.glb', pos: [10.4, 0, -13.4], rotY: Math.PI / 6, targetHeight: 1.05, snapBottomY: 0 },
    { file: '바스툴.glb', pos: [11.7, 0, -12.6], rotY: Math.PI / 6, targetHeight: 1.05, snapBottomY: 0 },
    { file: '바스툴.glb', pos: [13.0, 0, -11.8], rotY: Math.PI / 6, targetHeight: 1.05, snapBottomY: 0 },
    { file: '체리칵테일.glb', pos: [11.7, 1.35, -14.3], rotY: 0.4, targetHeight: 0.38 },
    { file: '피치칵테일.glb', pos: [12.8, 1.35, -13.6], rotY: -0.5, targetHeight: 0.38 },

    // 문 양옆 공백 보완용 배치 (출구 문 주변 동선/시선 정리)
    { file: 'guard.glb', pos: [-3.8, 0, 19.5], rotY: Math.PI, targetHeight: 1.95, snapBottomY: 0, anim: { type: 'idle' } },
    { file: 'guard.glb', pos: [3.8, 0, 19.5], rotY: Math.PI, targetHeight: 1.95, snapBottomY: 0, anim: { type: 'idle' } },
    { file: 'poolstaff.glb', pos: [6.8, 0, 18.8], rotY: -Math.PI * 0.75, targetHeight: 1.88, snapBottomY: 0, anim: { type: 'idle' } },
    { file: '야자수.glb', pos: [9.5, 0, 19.2], rotY: 1.1, targetHeight: 4.8, snapBottomY: 0, noCastShadow: true },

    // 출입구 문 양옆 & 후면 데크 공백 채우기용 인테리어 소품/가구/스태프
    { file: '로비화분.glb', pos: [-2.2, 0, 19.6], rotY: 0, targetHeight: 1.5, snapBottomY: 0, noCastShadow: true },
    { file: '로비화분.glb', pos: [2.2, 0, 19.6], rotY: 0, targetHeight: 1.5, snapBottomY: 0, noCastShadow: true },
    { file: '조각상.glb', pos: [-7.6, 0, 19.2], rotY: 0.4, targetHeight: 2.4, snapBottomY: 0 },
    { file: '조각상.glb', pos: [7.6, 0, 19.2], rotY: -0.4, targetHeight: 2.4, snapBottomY: 0 },
    { file: 'attendant.glb', pos: [-6.4, 0, 18.6], rotY: Math.PI, targetHeight: 1.82, snapBottomY: 0, anim: { type: 'idle' } },
    { file: 'attendant.glb', pos: [6.4, 0, 18.6], rotY: Math.PI, targetHeight: 1.82, snapBottomY: 0, anim: { type: 'idle' } },
    { file: '라운지소파.glb', pos: [-11.5, 0, 17.5], rotY: Math.PI * 0.75, targetHeight: 1.1, snapBottomY: 0 },
    { file: '1인용 소파.glb', pos: [-9.2, 0, 16.5], rotY: Math.PI * 0.6, targetHeight: 0.95, snapBottomY: 0 },
    { file: '1인용 소파.glb', pos: [9.2, 0, 16.5], rotY: -Math.PI * 0.6, targetHeight: 0.95, snapBottomY: 0 },
    { file: '바스툴.glb', pos: [10.8, 0, 15.8], rotY: -Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
    { file: '체리칵테일.glb', pos: [10.8, 0.92, 15.8], rotY: 0.3, targetHeight: 0.3 },
    { file: '피치칵테일.glb', pos: [-9.2, 0.97, 16.5], rotY: -0.4, targetHeight: 0.3 },
  ],

  interactables: [
    { id: 'vip-lounge-room', type: 'portal', name: 'VIP 라운지로 돌아가기', pos: [0, 0, 18.5], radius: 2.8 },
    { id: 'pool-jacuzzi', type: 'vending', name: 'VIP 월풀 자쿠지 즐기기', pos: [12.4, 0, -8.5], radius: 2.8 },
  ],

  seats: [
    { id: 'pool-bed-1', type: 'seat', pose: 'lay', name: '풀사이드 선베드 #1', pos: [-11.2, 0, -9.5], sitPos: [-11.2, 1.05, -9.5], lookAt: [0, 0.9, -9.5], radius: 2.0 },
    { id: 'pool-bed-2', type: 'seat', pose: 'lay', name: '풀사이드 선베드 #2', pos: [-11.2, 0, -5.0], sitPos: [-11.2, 1.05, -5.0], lookAt: [0, 0.9, -5.0], radius: 2.0 },
    { id: 'pool-bed-3', type: 'seat', pose: 'lay', name: '풀사이드 선베드 #3', pos: [-11.2, 0, 9.5], sitPos: [-11.2, 1.05, 9.5], lookAt: [0, 0.9, 9.5], radius: 2.0 },
  ],

  lights: [
    { type: 'point', color: 0x7dd3fc, intensity: 40, distance: 42, pos: [0, 7.1, -1.0], castShadow: true },
    { type: 'point', color: 0x2563eb, intensity: 28, distance: 20, pos: [0, 0.9, -7.5] },
    { type: 'point', color: 0x38bdf8, intensity: 24, distance: 20, pos: [0, 0.9, 5.5] },
    { type: 'point', color: 0x00e5ff, intensity: 22, distance: 24, pos: [-4.5, 4.4, -16.8] },
    { type: 'point', color: 0xff2a85, intensity: 22, distance: 24, pos: [4.5, 4.4, -16.8] },
    { type: 'point', color: 0xf59e0b, intensity: 24, distance: 18, pos: [-11.8, 3.4, -1.0] },
    { type: 'point', color: 0xa855f7, intensity: 26, distance: 18, pos: [11.8, 3.4, 2.0] },
  ],

  buildInterior: buildVipPoolInterior,
};