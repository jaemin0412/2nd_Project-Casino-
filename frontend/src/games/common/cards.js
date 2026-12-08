export const SUIT_MAP = {
  S: { symbol: '♠', red: false },
  C: { symbol: '♣', red: false },
  H: { symbol: '♥', red: true },
  D: { symbol: '♦', red: true },
};
export function parseCard(code) {
  if (!code || typeof code !== 'string') return { suit: '♠', rank: '?', red: false };
  const s = SUIT_MAP[code[0]] || { symbol: '♠', red: false };
  return { suit: s.symbol, rank: code.slice(1), red: s.red };
}
