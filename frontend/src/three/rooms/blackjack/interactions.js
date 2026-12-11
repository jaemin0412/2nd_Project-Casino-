export const blackjackInteractables = [
  { id: 'blackjack', name: '중앙 블랙잭 테이블', pos: [0, 0, 0], radius: 2.8 },
  { id: 'lobby-room', type: 'portal', name: '메인 로비로 나가기', pos: [0, 0, 11.65], radius: 0.8 },
  {
    id: 'bj-reception',
    type: 'reception',
    name: '어벤져스 안내 데스크',
    pos: [7.8, 0, 8],
    radius: 1.8,
    message:
      '🛎️ 히어로 홀: 레드카펫을 따라 중앙 블랙잭 테이블로 이동하세요. 왼쪽은 헐크, 오른쪽은 토르, 천장에서는 비행과 마법 시연을 감상할 수 있습니다.',
  },
];
