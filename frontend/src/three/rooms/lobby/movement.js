// 방별 스폰·복귀·이동 구역 설정. 공통 카메라/보행 로직은 CasinoScene.vue에 있습니다.
export const lobbyMovement = {
  spawnPos: [0, 1.7, 9.8],
  spawnLookAt: [0, 2.0, -6.0],
  returnSpawns: {
    'entrance-room': { pos: [0, 1.7, 9.8], lookAt: [0, 2.0, -6.0] },
    'vip-lounge-room': { pos: [10.4, 1.7, 1.8], lookAt: [0, 1.7, -1.0] },
    'baccarat-room': { pos: [-7.2, 1.7, -9.8], lookAt: [0, 1.7, 2.0] },
    'roulette-room': { pos: [0, 1.7, -9.8], lookAt: [0, 1.7, 4.0] },
    'poker-room': { pos: [7.2, 1.7, -9.8], lookAt: [0, 1.7, 2.0] },
    'slot-room': { pos: [-9.8, 1.7, -1.0], lookAt: [2.0, 1.7, -1.0] },
    'blackjack-room': { pos: [9.8, 1.7, -1.0], lookAt: [-2.0, 1.7, -1.0] },
  },
  stairPortals: [
    {
      targetRoomId: 'vip-lounge-room',
      minX: 8.6,
      maxX: 12.4,
      startZ: 4.8,   // 이 지점부터 화면이 서서히 어두워짐 (opacity 0 -> 1)
      triggerZ: 9.8, // 이 지점을 넘으면 VIP 라운지로 자동 이동
      minY: 0.35,    // 바닥이 아닌 계단 위에 올라섰을 때만 발동
    },
  ],
};
