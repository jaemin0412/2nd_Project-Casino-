import { evaluateBestHand } from '../deckAndEval.js';
const suits = { '♠': 'spades', '♥': 'hearts', '♦': 'diamonds', '♣': 'clubs' };
const base = (import.meta.env.BASE_URL || '/') + 'images/seven-card/cards/';
export const backImage = base + 'backdesign_1.png';
export function cardImage(card) {
  const rank = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[card?.rank] || card?.rank;
  return card?.hidden || !suits[card?.suit] || !rank ? backImage : base + rank + '_' + suits[card.suit] + '.png';
}
export function bestFive(cards) {
  if (cards.length < 5 || cards.some(c => c.hidden || !c.rank)) return [];
  let best = -Infinity, result = [];
  function choose(start, picked) {
    if (picked.length === 5) {
      const score = evaluateBestHand(picked.map(i => cards[i]), []).score;
      if (score > best) { best = score; result = picked; }
      return;
    }
    for (let i = start; i <= cards.length - (5 - picked.length); i++) choose(i + 1, [...picked, i]);
  }
  choose(0, []);
  return result;
}
export const chipTier = amount => amount >= 5000 ? 'gold' : amount >= 1000 ? 'red' : amount >= 500 ? 'purple' : 'white';
export const chipCount = amount => Math.min(8, Math.max(1, Math.ceil(amount / (amount >= 5000 ? 5000 : amount >= 1000 ? 1000 : 500))));
const example = text => text.split(' ').map(code => ({rank: Number(code.slice(0,-1)) || {A:14,K:13,Q:12,J:11}[code.slice(0,-1)], suit: code.slice(-1)}));
export const guide = [
 ['로열 스트레이트 플러시','A♠ K♠ Q♠ J♠ 10♠'], ['스트레이트 플러시','9♥ 8♥ 7♥ 6♥ 5♥'],
 ['포카드','K♠ K♥ K♦ K♣ 3♣'], ['풀하우스','Q♠ Q♥ Q♦ 8♠ 8♥'], ['플러시','A♦ J♦ 8♦ 5♦ 2♦'],
 ['스트레이트','9♠ 8♥ 7♦ 6♣ 5♠'], ['트리플','7♠ 7♥ 7♦ A♣ 3♣'],
 ['투페어','J♠ J♥ 5♦ 5♣ 2♠'], ['원페어','9♠ 9♥ A♦ 6♣ 3♠'], ['하이카드','A♠ J♥ 8♦ 5♣ 2♠']
].map(([name,cards])=>({name,cards:example(cards)}));
