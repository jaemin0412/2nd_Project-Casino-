// Lobby: 기존 interactables 값과 배열 순서를 그대로 보존합니다.
export const lobbyInteractables = [
  // 정면 3개 게임 (바카라 · 룰렛 · 포커)
  { id: 'baccarat-room', type: 'portal', name: '바카라 전용실', pos: [-7.2, 0, -12.0], radius: 2.8 },
  { id: 'roulette-room', type: 'portal', name: '룰렛 전용실', pos: [0, 0, -12.0], radius: 2.8 },
  { id: 'poker-room', type: 'portal', name: '주사위 클럽', pos: [7.2, 0, -12.0], radius: 2.8 },

  // 좌측 벽 (슬롯 · 홀덤) · 우측 벽 (블랙잭)
  { id: 'slot-room', type: 'portal', name: '슬롯 아케이드', pos: [-12.0, 0, -7.2], radius: 2.8 },
  { id: 'holdem-room', type: 'portal', name: '홀덤 전용실', pos: [-12.0, 0, 5.8], radius: 2.8 },
  { id: 'blackjack-room', type: 'portal', name: '블랙잭 전용실', pos: [12.0, 0, -1.0], radius: 2.8 },

  // 입구 통로 복귀 포탈
  { id: 'entrance-room', type: 'portal', name: '카지노 입구 통로', pos: [0, 0, 12.0], radius: 2.8 },

  // 자판기 & 당구대 상호작용
  { id: 'lobby-vending', type: 'vending', name: '로비 자판기 이용', pos: [-11.6, 0, -1.0], radius: 2.4 },
  { id: 'lobby-billiards', type: 'billiards', name: '로비 당구대 치기', pos: [-8.0, 0, 8.8], radius: 3.2 },
];