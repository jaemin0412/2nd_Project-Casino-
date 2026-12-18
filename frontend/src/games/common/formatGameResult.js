import {formatBaccaratDetail} from '../baccarat/formatResult.js';
import {formatRouletteDetail,formatRouletteSettlement} from '../roulette/formatResult.js';
import {formatSlotDetail} from '../slot/formatResult.js';
export function formatResult(gameCode, data) {
  const rouletteBets = gameCode === 'ROULETTE' ? data.settledBets : null;
  const bet = rouletteBets?.length
    ? {
        status: rouletteBets.some((entry) => entry.status === 'WON') ? 'WON' : 'LOST',
        payoutAmount: rouletteBets.reduce((sum, entry) => sum + entry.payoutAmount, 0),
        netProfit: rouletteBets.reduce((sum, entry) => sum + entry.netProfit, 0),
      }
    : data.bet ?? (gameCode === 'SLOT' ? data.settledBets?.[0] : undefined) ?? data;
  const status = bet.status || 'SETTLED';
  const payout = bet.payoutAmount ?? 0;
  const net = bet.netProfit ?? payout - (bet.betAmount ?? 0);
  const rouletteSettlement = gameCode === 'ROULETTE' ? formatRouletteSettlement(data) : null;
  const isWin = rouletteSettlement ? rouletteSettlement.net > 0 : status === 'WON' || status === 'WIN' || net > 0;

  let detail = '';
  const rawResult = data.result || data.round?.resultData;
  const parsed = typeof rawResult === 'string' ? JSON.parse(rawResult) : rawResult;

  if (parsed) {
    if (gameCode === 'SLOT' && parsed.reels) {
      detail = formatSlotDetail(parsed);
    } else if (gameCode === 'BACCARAT') {
      detail = formatBaccaratDetail(parsed);
    } else if (gameCode === 'ROULETTE') {
      detail = formatRouletteDetail(parsed);
    }
  }

  return {
    isWin,
    ...(gameCode === 'ROULETTE' ? { rouletteSettlement } : {}),
    payout,
    parsed,
    headline: isWin
      ? `WIN! +${payout.toLocaleString()} 칩 획득 (순이익 ${net >= 0 ? '+' : ''}${net.toLocaleString()})`
      : rouletteSettlement?.net === 0
        ? '순손익 없음'
        : status === 'PUSH'
        ? `PUSH (무승부 환불 +${payout.toLocaleString()})`
        : `LOSE (${net.toLocaleString()} 칩)`,
    detail,
  };
}