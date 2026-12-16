import { POKER_PEEK } from './pokerTuning.js';
// Fixed-position card interaction: palm-normalized pinch gap, never hand travel.
export class PokerCardInput {
  reset() {
    this.holding = false;
    this.closed = 0;
    this.progress = 0;
    this.last = 0;
    this.vSince = 0;
    this.pinchSince = 0;
    this.opened = false;
    this.released = false;
  }
  constructor() {
    this.reset();
  }
  update(points, now, aspect = 4 / 3, requireOpenFinger = false) {
    if (!points?.[20]) {
      if (now - this.last > 700) {
        this.released = this.holding;
        this.holding = false;
        this.progress = 0;
        this.pinchSince = 0;
        this.vSince = 0;
      }
      return this.value();
    }
    const d = (a, b) => Math.hypot((points[a].x - points[b].x) * aspect, points[a].y - points[b].y);
    const palm = Math.max(0.04, d(5, 17)),
      gap = d(4, 8) / palm;
    const extended = [5, 9, 13, 17].map(
      (i) => d(0, i + 3) > d(0, i + 1) * 1.14 && d(i, i + 3) > d(i, i + 1) * 1.25,
    );
    const v = extended[0] && extended[1] && !extended[2] && !extended[3];
    this.last = now;
    if (v && !requireOpenFinger) {
      this.vSince ||= now;
      if (now - this.vSince > POKER_PEEK.vHoldMs) {
        this.opened = true;
        this.progress = 1;
      }
    } else this.vSince = 0;
    if (!this.opened && !v) {
      if (!this.holding && gap < POKER_PEEK.pinchGap && (!requireOpenFinger || extended.slice(1).some(Boolean))) {
        this.pinchSince ||= now;
        if (now - this.pinchSince > POKER_PEEK.pinchHoldMs) {
          this.holding = true;
          this.closed = gap;
        }
      } else if (!this.holding) this.pinchSince = 0;
      if (this.holding) {
        // A fist can grip loosely. Tightening thumb/index must recalibrate the closed edge.
        this.closed = Math.min(this.closed, gap);
        this.progress = Math.max(0, Math.min(1, (gap - this.closed) / POKER_PEEK.openRange));
        if (this.progress > 0.98) {
          this.opened = true;
          this.progress = 1;
        }
      }
    }
    return this.value();
  }
  value() {
    return { holding: this.holding, progress: this.progress, opened: this.opened, released: this.released };
  }
}

export const HAND_RANKS = [
  '로열 스트레이트 플러시',
  '스트레이트 플러시',
  '포카드',
  '풀하우스',
  '플러시',
  '스트레이트',
  '트리플',
  '투페어',
  '원페어',
  '하이카드',
];
function five(cards) {
  const ranks = cards
    .map((c) => ({ A: 14, K: 13, Q: 12, J: 11 })[c.slice(1)] || Number(c.slice(1)))
    .sort((a, b) => b - a);
  const count = {};
  ranks.forEach((r) => (count[r] = (count[r] || 0) + 1));
  const groups = Object.values(count).sort((a, b) => b - a),
    unique = [...new Set(ranks)];
  const flush = cards.every((c) => c[0] === cards[0][0]);
  const straight =
    unique.length === 5 && (unique[0] - unique[4] === 4 || unique.join(',') === '14,5,4,3,2');
  if (flush && straight) return ranks[0] === 14 && ranks[1] === 13 ? 0 : 1;
  return groups[0] === 4
    ? 2
    : groups[0] === 3 && groups[1] === 2
      ? 3
      : flush
        ? 4
        : straight
          ? 5
          : groups[0] === 3
            ? 6
            : groups[0] === 2 && groups[1] === 2
              ? 7
              : groups[0] === 2
                ? 8
                : 9;
}
export function currentRank(cards) {
  cards = cards.filter((c) => /^[SHDC](A|K|Q|J|10|[2-9])$/.test(c || ''));
  if (cards.length < 5) {
    const n = {};
    cards.forEach((c) => (n[c.slice(1)] = (n[c.slice(1)] || 0) + 1));
    const g = Object.values(n).sort((a, b) => b - a);
    return g[0] === 4
      ? 2
      : g[0] === 3
        ? 6
        : g[0] === 2 && g[1] === 2
          ? 7
          : g[0] === 2
            ? 8
            : cards.length
              ? 9
              : -1;
  }
  let best = 9;
  for (let a = 0; a < cards.length - 4; a++)
    for (let b = a + 1; b < cards.length - 3; b++)
      for (let c = b + 1; c < cards.length - 2; c++)
        for (let d = c + 1; d < cards.length - 1; d++)
          for (let e = d + 1; e < cards.length; e++)
            best = Math.min(best, five([cards[a], cards[b], cards[c], cards[d], cards[e]]));
  return best;
}
