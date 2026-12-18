export function formatRouletteDetail(parsed) {
return `당첨 번호: ${parsed.winningNumber} (${parsed.color}, ${parsed.parity})`;
}
export function formatRouletteSettlement(data) {
  const bets = data.settledBets?.length ? data.settledBets : data.bet ? [data.bet] : [];
  if (!bets.length || bets.some(b => b.betAmount == null || b.payoutAmount == null)) return null;
  const stake = bets.reduce((sum,b) => sum + Number(b.betAmount), 0);
  const payout = bets.reduce((sum,b) => sum + Number(b.payoutAmount), 0);
  if (!Number.isSafeInteger(stake) || stake <= 0 || !Number.isSafeInteger(payout) || payout < 0) return null;
  return {stake,payout,net:payout-stake,refunded:bets.every(b=>Number(b.betAmount)===Number(b.payoutAmount)),
    balance:data.user?.chipBalance ?? data.chipBalance ?? data.afterBalance ?? null};
}
