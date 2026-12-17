import { evaluateBestHand } from './deckAndEval.js';

export const HOLDEM_BOTS = [
  { id: 'bot-1', name: '봇 · 리나', style: 'TAG', avatar: '♠', baseStack: 10000 },
  { id: 'bot-2', name: '봇 · 마커스', style: 'LAG', avatar: '♣', baseStack: 12000 },
  { id: 'bot-3', name: '봇 · 소피아', style: 'ROCK', avatar: '♦', baseStack: 14000 },
  { id: 'bot-4', name: '봇 · 빅터', style: 'CALL', avatar: '♥', baseStack: 16000 },
];

export function decideBotAction(bot, communityCards, currentBet, bbAmount) {
  const need = Math.max(0, currentBet - (bot.roundBet || 0));
  const evalRes = evaluateBestHand(bot.cards, communityCards);
  const strength = Math.min(1, (evalRes.cat + 1) / 5 + Math.random() * 0.25);

  if (need === 0) {
    if (strength > 0.72 && bot.stack >= bbAmount * 2) {
      return { type: 'RAISE', amount: (bot.roundBet || 0) + bbAmount * 2 };
    }
    return { type: 'CHECK' };
  }
  if (strength < 0.25 && need > bbAmount && bot.style !== 'CALL') {
    return { type: 'FOLD' };
  }
  if (strength > 0.82 && bot.stack > need + bbAmount * 2) {
    return { type: 'RAISE', amount: currentBet + bbAmount * 2 };
  }
  return { type: 'CALL' };
}