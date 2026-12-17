const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export function rankLabel(r) {
  if (r === 14) return 'A';
  if (r === 13) return 'K';
  if (r === 12) return 'Q';
  if (r === 11) return 'J';
  return String(r);
}

export function isRedSuit(suit) {
  return suit === '♥' || suit === '♦';
}

export function createShuffledDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        id: `${rank}-${suit}`,
        suit,
        rank,
        label: `${rankLabel(rank)}${suit}`,
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function scoreFive(cards) {
  const ranks = cards.map((c) => c.rank).sort((a, b) => b - a);
  const suits = cards.map((c) => c.suit);
  const isFlush = suits.every((s) => s === suits[0]);

  const counts = new Map();
  for (const r of ranks) {
    counts.set(r, (counts.get(r) || 0) + 1);
  }
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);

  let straightHigh = 0;
  const uniq = [...new Set(ranks)].sort((a, b) => b - a);
  if (uniq.length === 5) {
    if (uniq[0] - uniq[4] === 4) {
      straightHigh = uniq[0];
    } else if (
      uniq[0] === 14 &&
      uniq[1] === 5 &&
      uniq[2] === 4 &&
      uniq[3] === 3 &&
      uniq[4] === 2
    ) {
      straightHigh = 5;
    }
  }

  const makeScore = (cat, tbs) => {
    let s = cat * 1e10;
    tbs.forEach((v, idx) => {
      s += v * Math.pow(15, 4 - idx);
    });
    return s;
  };

  if (isFlush && straightHigh > 0) {
    return {
      cat: 8,
      name:
        straightHigh === 14
          ? '로열 스트레이트 플러시'
          : `${rankLabel(straightHigh)} 하이 스트레이트 플러시`,
      score: makeScore(8, [straightHigh]),
    };
  }
  if (groups[0][1] === 4) {
    return {
      cat: 7,
      name: `${rankLabel(groups[0][0])} 포카드`,
      score: makeScore(7, [groups[0][0], groups[1][0]]),
    };
  }
  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return {
      cat: 6,
      name: `${rankLabel(groups[0][0])} 풀하우스`,
      score: makeScore(6, [groups[0][0], groups[1][0]]),
    };
  }
  if (isFlush) {
    return {
      cat: 5,
      name: `${rankLabel(ranks[0])} 하이 플러시`,
      score: makeScore(5, ranks),
    };
  }
  if (straightHigh > 0) {
    return {
      cat: 4,
      name: `${rankLabel(straightHigh)} 하이 스트레이트`,
      score: makeScore(4, [straightHigh]),
    };
  }
  if (groups[0][1] === 3) {
    return {
      cat: 3,
      name: `${rankLabel(groups[0][0])} 트리플`,
      score: makeScore(3, [groups[0][0], ...groups.slice(1).map((g) => g[0])]),
    };
  }
  if (groups[0][1] === 2 && groups[1][1] === 2) {
    const hi = Math.max(groups[0][0], groups[1][0]);
    const lo = Math.min(groups[0][0], groups[1][0]);
    return {
      cat: 2,
      name: `${rankLabel(hi)}·${rankLabel(lo)} 투페어`,
      score: makeScore(2, [hi, lo, groups[2][0]]),
    };
  }
  if (groups[0][1] === 2) {
    return {
      cat: 1,
      name: `${rankLabel(groups[0][0])} 원페어`,
      score: makeScore(1, [groups[0][0], ...groups.slice(1).map((g) => g[0])]),
    };
  }
  return {
    cat: 0,
    name: `${rankLabel(ranks[0])} 하이카드`,
    score: makeScore(0, ranks),
  };
}

function pickFive(arr, k, start = 0, cur = [], out = []) {
  if (cur.length === k) {
    out.push([...cur]);
    return out;
  }
  for (let i = start; i <= arr.length - (k - cur.length); i++) {
    cur.push(arr[i]);
    pickFive(arr, k, i + 1, cur, out);
    cur.pop();
  }
  return out;
}

export function evaluateBestHand(holeCards, communityCards) {
  const pool = [...(holeCards || []), ...(communityCards || [])];
  if (pool.length < 5) {
    const top = [...pool].sort((a, b) => b.rank - a.rank)[0];
    return {
      cat: 0,
      name: `${rankLabel(top?.rank || 14)} 하이카드`,
      score: top?.rank || 14,
    };
  }
  let best = null;
  for (const combo of pickFive(pool, 5)) {
    const res = scoreFive(combo);
    if (!best || res.score > best.score) best = res;
  }
  return best;
}