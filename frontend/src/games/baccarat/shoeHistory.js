const SHOE_SIZE = 104;

export function currentShoeResults(table, history) {
  if (Array.isArray(table?.shoeResults)) return table.shoeResults;
  if (!Number.isInteger(table?.remainingCards) || !table.shoeSerial || !table.roundNo) return [];

  const currentSettled = table.phase === 'RESULT' || table.phase === 'WAITING';
  const currentDrawn = (table.playerCards?.length ?? 0) + (table.bankerCards?.length ?? 0);
  let settledCards = SHOE_SIZE - table.remainingCards - (currentSettled ? 0 : currentDrawn);
  const rows = [];
  let lastRoundNo = table.roundNo + (currentSettled ? 1 : 0);
  for (let i = history.length - 1; i >= 0 && settledCards > 0; i--) {
    const row = history[i];
    if (row.roundNo >= lastRoundNo) continue;
    if (row.roundNo !== lastRoundNo - 1) break;
    const count = (row.playerCards?.length ?? 0) + (row.bankerCards?.length ?? 0);
    if (count < 4 || count > 6 || count > settledCards) break;
    rows.push(row);
    settledCards -= count;
    lastRoundNo = row.roundNo;
  }
  return rows.reverse();
}
