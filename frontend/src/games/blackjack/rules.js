export function calcBjScore(hand) {
  let total = 0;
  let aces = 0;
  for (const c of hand) {
    if (c.rank === 14) {
      total += 11;
      aces += 1;
    } else if (c.rank >= 10) {
      total += 10;
    } else {
      total += c.rank;
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}