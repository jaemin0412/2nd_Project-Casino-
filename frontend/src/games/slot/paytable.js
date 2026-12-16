const classic = [
  ['777', '50×'], ['◆ ◆ ◆', '20×'], ['벨 3개', '12×'], ['BAR 3개', '8×'],
  ['레몬 3개', '5×'], ['체리 3개', '3×'], ['7 두 개', '3×'], ['체리 두 개', '2×'],
];
const paylines = [
  ['같은 기호 5개', '50×'], ['같은 기호 4개', '15×'], ['같은 기호 3개', '5×'],
];
export const slotPaytables = {
  'slot-left-1': { rows: classic },
  'slot-right-1': { rows: paylines, note: '5개 라인에서 왼쪽 첫 릴부터 연속 일치' },
  'slot-right-2': { rows: [['벨 2개 이상', '프리스핀 3회'], ...classic] },
  'slot-right-3': {
    rows: [['코인 6개 이상', '홀드 앤 스핀'], ...paylines],
    note: '보너스 코인을 모아 코인에 표시된 배율을 합산',
  },
};
