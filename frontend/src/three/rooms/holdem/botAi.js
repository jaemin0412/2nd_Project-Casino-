import { evaluateBestHand } from './deckAndEval.js';

export const HOLDEM_BOTS = [
  { id: 'bot-1', name: '김충만', style: 'TAG', avatar: '♠', baseStack: 5000000 },
  { id: 'bot-2', name: '이중해', style: 'LAG', avatar: '♣', baseStack: 5000000 },
  { id: 'bot-3', name: '이영광', style: 'ROCK', avatar: '♦', baseStack: 5000000 },
  { id: 'bot-4', name: '최동완', style: 'CALL', avatar: '♥', baseStack: 5000000 },
];

export function decideBotAction(
  bot,
  communityCards,
  currentBet,
  bbAmount,
  { raiseCount = 0, maxRaises = 3 } = {},
) {
  const need = Math.max(0, currentBet - (bot.roundBet || 0));
  const evalRes = evaluateBestHand(bot.cards, communityCards);
  const strength = Math.min(1, (evalRes.cat + 1) / 5 + Math.random() * 0.25);
  const allowRaise = raiseCount < maxRaises;

  if (need === 0) {
    if (allowRaise && strength > 0.72 && bot.stack >= bbAmount * 2) {
      return { type: 'RAISE', amount: (bot.roundBet || 0) + bbAmount * 2 };
    }
    return { type: 'CHECK' };
  }

  if (strength < 0.25 && need > bbAmount && bot.style !== 'CALL') {
    return { type: 'FOLD' };
  }

  if (allowRaise && strength > 0.82 && bot.stack > need + bbAmount * 2) {
    return { type: 'RAISE', amount: currentBet + bbAmount * 2 };
  }

  return { type: 'CALL' };
}