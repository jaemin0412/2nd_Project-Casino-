import { evaluateBestHand, rankLabel } from '../deckAndEval.js';

export function evaluateVisibleHand(holeCards, communityCards = []) {
  if (!holeCards?.length || holeCards.some(card => !card || card.hidden || !card.rank)) return null;
  const cards = [...holeCards, ...communityCards.filter(card => card && !card.hidden && card.rank)];
  if (cards.length < 5) {
    // In hold'em the two private cards can already form a pair before the flop.
    const ranks = cards.map(card => Number(card.rank)).sort((a, b) => b - a);
    const pair = ranks.find((rank, index) => index > 0 && ranks[index - 1] === rank);
    return {
      cat: pair ? 1 : 0,
      name: pair ? rankLabel(pair) + ' 원페어' : rankLabel(ranks[0]) + ' 하이카드',
      rank: pair ? 9 : 10,
      bestCards: pair ? cards.filter(card => Number(card.rank) === pair) : cards.filter(card => Number(card.rank) === ranks[0]),
    };
  }
  let best = null;
  function select(start, chosen) {
    if (chosen.length === 5) {
      const result = evaluateBestHand(chosen, []);
      if (!best || result.score > best.score) best = { ...result, bestCards: chosen };
      return;
    }
    for (let index = start; index <= cards.length - (5 - chosen.length); index++) {
      select(index + 1, [...chosen, cards[index]]);
    }
  }
  select(0, []);
  return { ...best, rank: best.name === '로열 스트레이트 플러시' ? 1 : 10 - best.cat };
}

export function isBestCard(evaluation, card) {
  return Boolean(card && evaluation?.bestCards.some(best => best.rank === card.rank && best.suit === card.suit));
}
