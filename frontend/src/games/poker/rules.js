export const HAND_NAMES = [
  '하이카드',
  '원 페어',
  '투 페어',
  '트리플',
  '스트레이트',
  '플러시',
  '풀 하우스',
  '포카드',
  '스트레이트 플러시',
  '로열 스트레이트 플러시',
];

export function compareTuples(a, b) {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const diff = (a[i] || 0) - (b[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function evaluateFive(cards) {
  const ranks = cards.map((c) => c.rank).sort((a, b) => b - a);
  const isFlush = cards.every((c) => c.suit === cards[0].suit);

  const countMap = {};
  for (const r of ranks) countMap[r] = (countMap[r] || 0) + 1;
  const groups = Object.entries(countMap)
    .map(([r, cnt]) => ({ rank: Number(r), cnt }))
    .sort((a, b) => b.cnt - a.cnt || b.rank - a.rank);

  const unique = [...new Set(ranks)];
  let straightHigh = 0;
  if (unique.length === 5) {
    if (unique[0] - unique[4] === 4) {
      straightHigh = unique[0];
    } else if (unique[0] === 14 && unique[1] === 5 && unique[4] === 2) {
      straightHigh = 5;
    }
  }

  let tuple;
  let nameIdx;
  if (isFlush && straightHigh > 0) {
    nameIdx = straightHigh === 14 ? 9 : 8;
    tuple = [nameIdx, straightHigh];
  } else if (groups[0].cnt === 4) {
    nameIdx = 7;
    tuple = [7, groups[0].rank, groups[1].rank];
  } else if (groups[0].cnt === 3 && groups[1].cnt === 2) {
    nameIdx = 6;
    tuple = [6, groups[0].rank, groups[1].rank];
  } else if (isFlush) {
    nameIdx = 5;
    tuple = [5, ...ranks];
  } else if (straightHigh > 0) {
    nameIdx = 4;
    tuple = [4, straightHigh];
  } else if (groups[0].cnt === 3) {
    nameIdx = 3;
    tuple = [3, groups[0].rank, groups[1].rank, groups[2].rank];
  } else if (groups[0].cnt === 2 && groups[1].cnt === 2) {
    nameIdx = 2;
    tuple = [2, groups[0].rank, groups[1].rank, groups[2].rank];
  } else if (groups[0].cnt === 2) {
    nameIdx = 1;
    tuple = [1, groups[0].rank, groups[1].rank, groups[2].rank, groups[3].rank];
  } else {
    nameIdx = 0;
    tuple = [0, ...ranks];
  }

  return { tuple, name: HAND_NAMES[nameIdx] };
}

export function evaluateBestHand(cards) {
  if (cards.length < 5) return null;
  let best = null;
  const n = cards.length;
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const ev = evaluateFive([cards[a], cards[b], cards[c], cards[d], cards[e]]);
            if (!best || compareTuples(ev.tuple, best.tuple) > 0) {
              best = ev;
            }
          }
        }
      }
    }
  }
  return best;
}