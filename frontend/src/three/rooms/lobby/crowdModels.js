export const lobbyCrowdModels = [
  // 입구 안내 스태프 (제자리에서 주변 둘러보기)
  { file: '노트든 서있는 여직원.glb', pos: [-3.8, 0, 5.2], rotY: 0.45, targetHeight: 1.78, snapBottomY: 0, anim: { type: 'idle' } },
  { file: '서있는 남자 웨이터.glb', pos: [3.8, 0, 5.2], rotY: -0.45, targetHeight: 1.85, snapBottomY: 0, anim: { type: 'idle' } },

  // 로비 좌측 순찰 (위아래로 걸어다님)
  {
    file: '서있는 남자 웨이터.glb',
    pos: [-6.5, 0, 4.0],
    rotY: 0,
    targetHeight: 1.84,
    snapBottomY: 0,
    anim: { type: 'patrol', points: [[-6.5, 4.0], [-6.5, -5.0]], speed: 1.1 },
  },

  // 로비 우측 순찰
  {
    file: '노트든 서있는 여직원.glb',
    pos: [6.5, 0, -5.0],
    rotY: 0,
    targetHeight: 1.76,
    snapBottomY: 0,
    anim: { type: 'patrol', points: [[6.5, -5.0], [6.5, 4.0]], speed: 1.0 },
  },

  // 분수대 주변 관전객 (제자리 움직임)
  { file: 'citrusgirl-lobby-turn.glb', pos: [-4.6, 0, -6.5], rotY: 0.3, targetHeight: 1.76, snapBottomY: 0, anim: { type: 'dance' } },
  { file: '레이싱모델.glb', pos: [4.6, 0, -6.5], rotY: -0.3, targetHeight: 1.76, snapBottomY: 0, anim: { type: 'idle' } },
];