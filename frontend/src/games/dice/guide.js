export const pips = [
  [], ['m'], ['tl', 'br'], ['tl', 'm', 'br'], ['tl', 'tr', 'bl', 'br'],
  ['tl', 'tr', 'm', 'bl', 'br'], ['tl', 'tr', 'ml', 'mr', 'bl', 'br'],
];
export const games = [
  { id: 'SIC_BO', title: '식보', english: 'Sic Bo', count: 3, question: '주사위 3개를 보고 작음·큼·같은 눈 중 하나를 맞혀요.',
    example: '2 + 3 + 4 = 9면 작음. 3·3·3처럼 눈이 모두 같으면 같은 눈 3개예요.',
    choices: [['SMALL','작음 4–10'], ['BIG','큼 11–17'], ['TRIPLE','같은 눈 3개']] },
  { id: 'CHUCK', title: '척어럭', english: 'Chuck-a-Luck', count: 3, question: '1부터 6까지 숫자 하나를 고르세요.',
    example: '예를 들어 4를 골랐다면, 4·4·2에서 두 개가 맞아요.', choices: [1,2,3,4,5,6].map(value => [String(value), String(value)]) },
  { id: 'CRAPS', title: '크랩스', english: 'Craps', count: 2, question: '한 사람이 주사위 2개를 던져요. 혼자라면 딜러가 던져요.',
    example: '첫 굴림은 7·11이면 성공, 2·3·12면 실패. 그 외 숫자는 목표가 돼요. 이후 7보다 목표가 먼저 나오면 성공입니다. 첫 굴림이 12일 때 실패에 건 칩은 돌려받아요.',
    choices: [['PASS','성공에 걸기'], ['DONT_PASS','실패에 걸기']] },
];
