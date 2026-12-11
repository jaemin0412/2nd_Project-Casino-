export function formatSlotDetail(parsed) {
if (parsed.variant === 'MULTILINE_5') {
  const wins = parsed.winningLines;
  if (!wins.length) return '당첨선 0개';
  return wins.map(({ line, matched, multiplier }) => `${line}번 선 · ${matched}개 일치 · ${multiplier}배`).join(' / ');
}
if (parsed.variant === 'FREE_SPINS' && parsed.freeSpins.length) {
  return `프리스핀 ${parsed.freeSpins.length}회 · 보너스 지급 ${parsed.bonusMultiplier}배`;
}
if (parsed.variant === 'HOLD_AND_SPIN') {
  const details = [`기본 당첨선 ${parsed.winningLines.length}개`];
  if (parsed.holdSpin) details.push(`홀드 앤 스핀 · 코인 보너스 ${parsed.holdSpin.coinMultiplier}배`);
  return details.join(' / ');
}
return `릴: [ ${parsed.reels.join(' | ')} ] (${parsed.outcomeLabel || ''})`;
}