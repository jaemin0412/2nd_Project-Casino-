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
      const label = `${rankLabel(rank)}${suit}`;
      deck.push({
        id: `${rank}-${suit}`,
        suit,
        rank,
        label,
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function cardSignature(card) {
  if (!card) return '';
  if (card.label) return card.label;
  if (card.rank && card.suit) return `${rankLabel(card.rank)}${card.suit}`;
  return String(card.id || '');
}

function buildRemainingDeck(knownCards = []) {
  const used = new Set(knownCards.map(cardSignature).filter(Boolean));
  const pool = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      const label = `${rankLabel(rank)}${suit}`;
      if (!used.has(label)) {
        pool.push({
          id: `${rank}-${suit}`,
          suit,
          rank,
          label,
        });
      }
    }
  }
  return pool;
}

function drawRandomFrom(arr, count) {
  const copy = arr.slice();
  const picked = [];
  for (let i = 0; i < count && copy.length > 0; i++) {
    const idx = Math.floor(Math.random() * copy.length);
    picked.push(copy[idx]);
    copy[idx] = copy[copy.length - 1];
    copy.pop();
  }
  return { picked, rest: copy };
}

export function estimateWinProbability(myCards, boardCards = [], opponentCount = 1, iterations = 140) {
  if (!Array.isArray(myCards) || myCards.length < 2) return null;
  const comm = Array.isArray(boardCards) ? boardCards : [];
  const oppCount = Math.max(1, Number(opponentCount || 1));
  const needBoard = Math.max(0, 5 - comm.length);
  const remaining = buildRemainingDeck([...myCards, ...comm]);

  if (remaining.length < oppCount * 2 + needBoard) return null;

  let totalEquity = 0;

  for (let i = 0; i < iterations; i++) {
    const boardSample = drawRandomFrom(remaining, needBoard);
    const fullBoard = [...comm, ...boardSample.picked];
    const myEval = evaluateBestHand(myCards, fullBoard);
    const myScore = Number(myEval?.score ?? 0);

    let oppPool = boardSample.rest;
    let maxOppScore = -Infinity;
    let equalCount = 0;

    for (let o = 0; o < oppCount; o++) {
      const oppSample = drawRandomFrom(oppPool, 2);
      oppPool = oppSample.rest;
      const oppEval = evaluateBestHand(oppSample.picked, fullBoard);
      const oppScore = Number(oppEval?.score ?? 0);
      if (oppScore > maxOppScore) {
        maxOppScore = oppScore;
        equalCount = 1;
      } else if (oppScore === maxOppScore) {
        equalCount += 1;
      }
    }

    if (myScore > maxOppScore) {
      totalEquity += 1;
    } else if (myScore === maxOppScore) {
      totalEquity += 1 / (equalCount + 1);
    }
  }

  const pct = Math.round((totalEquity / iterations) * 100);
  return Math.max(1, Math.min(99, pct));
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