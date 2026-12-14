export const blackjackInteractables = [
  { id: 'blackjack', name: '중앙 블랙잭 테이블', pos: [0, 0, 0], radius: 2.8 },
  { id: 'lobby-room', type: 'portal', name: '메인 로비로 나가기', pos: [0, 0, 11.65], radius: 0.8 },
  {
    id: 'bj-reception',
    type: 'reception',
    name: 'aGUCCIm · 블랙잭 안내 데스크',
    pos: [7.8, 0, 8],
    radius: 1.8,
    message:
      '테이블에서 참가를 선택하세요. 21에 가깝게 만들되 넘으면 패배합니다. 내 카드를 들춘 뒤 HIT 또는 STAND를 고르세요. 왼쪽 벤치에서는 착석 없이 공간을 관람할 수 있습니다.',
  },
];
