export const ACTION_LABELS = Object.freeze({
  CALL: '콜', CHECK: '체크', PING: '삥', DDADANG: '따당',
  HALF: '하프', ALLIN: '올인', RAISE: '따당', FOLD: '다이', ANTE: '기본 판돈',
});

const tiers = [
  { name: 'copper', minimum: 1 }, { name: 'silver', minimum: 10000 },
  { name: 'gold', minimum: 50000 }, { name: 'notes', minimum: 100000 },
  { name: 'silverbar', minimum: 500000 }, { name: 'goldbar', minimum: 1000000 },
];

export function moneyTier(amount) {
  return [...tiers].reverse().find(t => amount >= t.minimum)?.name || 'copper';
}

export function moneyPieces(amount) {
  if (!amount) return [];
  const tier = [...tiers].reverse().find(t => amount >= t.minimum) || tiers[0];
  const divisor = tier.name === 'copper' ? 500 : tier.minimum;
  const count = Math.min(14, Math.max(1, Math.ceil(amount / divisor)));
  return Array.from({ length: count }, (_, index) => ({
    tier: tier.name,
    x: ((index * 37) % 115) - 57,
    y: ((index * 19) % 43) - 21,
    rotation: ((index * 47) % 120) - 60,
  }));
}

const actionPattern = /^(콜|체크|다이\/폴드|다이|PING|DDADANG|HALF|ALLIN|RAISE)(?:\s|$)/;

export function newActionLogs(next, previous, seats) {
  if (!next.length) return [];
  let added = next.length;
  // Find the largest retained tail from the prior newest-first log list.
  for (let i = 0; i < next.length; i++) {
    const retained = next.length - i;
    if (retained <= previous.length && next.slice(i).every((line, p) => line === previous[p])) {
      added = i;
      break;
    }
  }
  const actions = [];
  for (const line of next.slice(0, added).reverse()) {
    for (const seat of seats) {
      const prefix = (seat.nickname || '') + ' ';
      if (seat.type === 'empty' || !seat.nickname || !line.startsWith(prefix)) continue;
      const match = line.slice(prefix.length).match(actionPattern);
      if (!match) continue;
      const type = ({ 콜: 'CALL', 체크: 'CHECK', 다이: 'FOLD', '다이/폴드': 'FOLD' })[match[1]] || match[1];
      actions.push({ type, seatIndex: seat.seatIndex });
      break;
    }
  }
  return actions;
}
