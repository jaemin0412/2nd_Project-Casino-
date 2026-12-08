import {formatBaccaratDetail} from '../baccarat/formatResult.js';
import {formatRouletteDetail} from '../roulette/formatResult.js';
import {formatSlotDetail} from '../slot/formatResult.js';
export function formatResult(gameCode, data) {
  const bet = data.bet || data;
  const status = bet.status || 'SETTLED';
  const payout = bet.payoutAmount ?? 0;
  const net = bet.netProfit ?? payout - (bet.betAmount ?? 0);
  const isWin = status === 'WON' || status === 'WIN' || net > 0;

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
    payout,
    parsed,
    headline: isWin
      ? `WIN! +${payout.toLocaleString()} 칩 획득 (순이익 ${net >= 0 ? '+' : ''}${net.toLocaleString()})`
      : status === 'PUSH'
        ? `PUSH (무승부 환불 +${payout.toLocaleString()})`
        : `LOSE (${net.toLocaleString()} 칩)`,
    detail,
  };
}