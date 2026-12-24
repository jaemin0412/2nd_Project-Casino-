import { rankLabel } from '../deckAndEval.js';
import { evaluateVisibleHand } from '../holdem/holdemLiveRank.js';

function rankGroups(cards) {
  const groups = new Map();
  for (const card of cards) {
    const rank = Number(card.rank);
    if (!groups.has(rank)) groups.set(rank, []);
    groups.get(rank).push(card);
  }
  return [...groups.entries()].sort((a, b) => b[1].length - a[1].length || b[0] - a[0]);
}

function evaluatePartial(cards) {
  const groups = rankGroups(cards);
  const [first, second] = groups;
  const firstRank = rankLabel(first[0]);
  const count = first[1].length;
  if (count === 4) return { cat: 7, rank: 3, name: firstRank + ' 포카드', coreCards: first[1] };
  if (count === 3) return { cat: 3, rank: 7, name: firstRank + ' 트리플', coreCards: first[1] };
  if (count === 2 && second?.[1].length === 2) {
    return {
      cat: 2, rank: 8,
      name: firstRank + '·' + rankLabel(second[0]) + ' 투페어',
      coreCards: [...first[1], ...second[1]],
    };
  }
  if (count === 2) return { cat: 1, rank: 9, name: firstRank + ' 원페어', coreCards: first[1] };
  return { cat: 0, rank: 10, name: firstRank + ' 하이카드', coreCards: first[1] };
}

function evaluateArrived(cards) {
  if (!cards.length) return null;
  if (cards.length < 5) return evaluatePartial(cards);

  const best = evaluateVisibleHand(cards);
  const groups = rankGroups(best.bestCards);
  let coreCards;
  switch (best.cat) {
    case 0:
      coreCards = groups[0][1];
      break;
    case 1:
    case 3:
    case 7:
      coreCards = groups[0][1];
      break;
    case 2:
      coreCards = [...groups[0][1], ...groups[1][1]];
      break;
    case 6:
      coreCards = groups.flatMap(([, group]) => group);
      break;
    default: {
      // Straights with a low ace are ordered 5, 4, 3, 2, A.
      const lowAce = (best.cat === 4 || best.cat === 8) &&
        best.bestCards.some(card => card.rank === 14) &&
        best.bestCards.some(card => card.rank === 2);
      const value = card => lowAce && card.rank === 14 ? 1 : Number(card.rank);
      coreCards = [...best.bestCards].sort((a, b) => value(b) - value(a));
      break;
    }
  }
  return { ...best, coreCards };
}

/**
 * Only arrived, face-up private cards enter the display evaluator.
 * Original indices remain stable for card-flight targets and server snapshots.
 */
export function arrangeSevenCardHand(cards = [], seatIndex, pending) {
  const entries = cards.map((card, index) => ({
    card,
    index,
    pending: Boolean(pending?.has(seatIndex + ':' + index)),
  }));
  const arrived = entries.filter(entry => !entry.pending && entry.card && !entry.card.hidden && entry.card.rank);
  const sorted = [...arrived].sort((a, b) => Number(b.card.rank) - Number(a.card.rank) || a.index - b.index);
  const evaluation = evaluateArrived(sorted.map(entry => entry.card));
  const core = evaluation?.coreCards || [];
  const coreOrder = new Map(core.map((card, index) => [card, index]));
  const best = sorted.filter(entry => coreOrder.has(entry.card))
    .sort((a, b) => coreOrder.get(a.card) - coreOrder.get(b.card));
  const rest = sorted.filter(entry => !coreOrder.has(entry.card));
  const remaining = entries.filter(entry => !arrived.includes(entry));
  return {
    evaluation,
    arrivedCount: arrived.length,
    entries: [...best.map(entry => ({ ...entry, best: true })), ...rest, ...remaining],
  };
}
