// src/three/rooms/holdem/hwatuDeck.js
// 3장 섯다용 1~10월 화투 20장 덱 (public/images/hwatu/*.jpg 매핑)

const RAW_HWATU_CARDS = [
  { id: '1-kwang', month: 1, kind: 'KWANG', label: '1월 송학', short: '1광', badge: '광', isKwang: true, isYul: false },
  { id: '1-tti', month: 1, kind: 'TTI', label: '1월 홍단', short: '1띠', badge: '띠', isKwang: false, isYul: false },
  { id: '2-tti', month: 2, kind: 'TTI', label: '2월 홍단', short: '2띠', badge: '띠', isKwang: false, isYul: false },
  { id: '2-yul', month: 2, kind: 'YUL', label: '2월 매화', short: '2열', badge: '열', isKwang: false, isYul: true },
  { id: '3-kwang', month: 3, kind: 'KWANG', label: '3월 벚꽃', short: '3광', badge: '광', isKwang: true, isYul: false },
  { id: '3-tti', month: 3, kind: 'TTI', label: '3월 홍단', short: '3띠', badge: '띠', isKwang: false, isYul: false },
  { id: '4-tti', month: 4, kind: 'TTI', label: '4월 초단', short: '4띠', badge: '띠', isKwang: false, isYul: false },
  { id: '4-yul', month: 4, kind: 'YUL', label: '4월 흑싸리', short: '4열', badge: '열', isKwang: false, isYul: true },
  { id: '5-tti', month: 5, kind: 'TTI', label: '5월 초단', short: '5띠', badge: '띠', isKwang: false, isYul: false },
  { id: '5-yul', month: 5, kind: 'YUL', label: '5월 난초', short: '5열', badge: '열', isKwang: false, isYul: true },
  { id: '6-tti', month: 6, kind: 'TTI', label: '6월 청단', short: '6띠', badge: '띠', isKwang: false, isYul: false },
  { id: '6-yul', month: 6, kind: 'YUL', label: '6월 모란', short: '6열', badge: '열', isKwang: false, isYul: true },
  { id: '7-tti', month: 7, kind: 'TTI', label: '7월 초단', short: '7띠', badge: '띠', isKwang: false, isYul: false },
  { id: '7-yul', month: 7, kind: 'YUL', label: '7월 홍싸리', short: '7열', badge: '열', isKwang: false, isYul: true },
  { id: '8-kwang', month: 8, kind: 'KWANG', label: '8월 공산', short: '8광', badge: '광', isKwang: true, isYul: false },
  { id: '8-yul', month: 8, kind: 'YUL', label: '8월 기러기', short: '8열', badge: '열', isKwang: false, isYul: true },
  { id: '9-tti', month: 9, kind: 'TTI', label: '9월 청단', short: '9띠', badge: '띠', isKwang: false, isYul: false },
  { id: '9-yul', month: 9, kind: 'YUL', label: '9월 국화', short: '9열', badge: '열', isKwang: false, isYul: true },
  { id: '10-tti', month: 10, kind: 'TTI', label: '10월 청단', short: '10띠', badge: '띠', isKwang: false, isYul: false },
  { id: '10-yul', month: 10, kind: 'YUL', label: '10월 단풍', short: '10열', badge: '열', isKwang: false, isYul: true },
];

export function getHwatuImageSrc(card) {
  if (!card?.id) return '/images/hwatu/back-red.jpg';
  return `/images/hwatu/${card.id}.jpg`;
}

export function createShuffledHwatuDeck() {
  const deck = RAW_HWATU_CARDS.map((c) => ({ ...c, img: getHwatuImageSrc(c) }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}