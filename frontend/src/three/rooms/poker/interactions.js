export const pokerInteractables = [
  { id: 'poker', name: '포커 게임 참여', pos: [0, 0, 5.25], radius: 1.9 },
  { id: 'lobby-room', type: 'portal', name: '메인 로비로 나가기', pos: [0, 0, 9.2], radius: 1.8 },
  {
    id: 'poker-guide',
    type: 'room-guide',
    guide: 'poker',
    name: '포커 족보 액자 보기',
    pos: [-5.1, 0, -3.75],
    radius: 1.8,
  },
  {
    id: 'poker-secret',
    type: 'secret-door',
    name: '비밀 책장문 열어 두기 / 자동 모드',
    pos: [4, 0, -4.5],
    radius: 1.8,
  },
];
