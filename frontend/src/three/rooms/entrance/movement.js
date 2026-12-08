// 방별 스폰·복귀·이동 구역 설정. 공통 카메라/보행 로직은 CasinoScene.vue에 있습니다.
export const entranceMovement = {
  spawnPos: [0, 1.7, 8.8],
  spawnLookAt: [0, 2.0, -10.0],
  returnSpawns: {
    'lobby-room': { pos: [0, 1.7, -8.2], lookAt: [0, 1.7, 6.0] },
  },
};
