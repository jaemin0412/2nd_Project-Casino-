// src/three/rooms/holdem/evaluateSeotdaHand.js

export function evaluateSeotdaHand(cards = []) {
  if (!Array.isArray(cards) || cards.length < 2) {
    return { cat: 0, score: 0, name: cards.length === 1 ? `${cards[0].month}월 대기` : '대기', special: null };
  }

  const [a, b] = cards;
  const m1 = Math.min(a.month, b.month);
  const m2 = Math.max(a.month, b.month);
  const bothKwang = a.isKwang && b.isKwang;
  const isKwang = (c) => Boolean(c?.isKwang || c?.kind === 'kwang');
  const isYul = (c) => Boolean(c?.isYul || c?.kind === 'yul');

  // 1) 광땡 (38 > 18 > 13)
  if (bothKwang && m1 === 3 && m2 === 8) return { cat: 5, score: 500, name: '38광땡', special: 'KWANG_38' };
  if (bothKwang && m1 === 1 && m2 === 8) return { cat: 4, score: 490, name: '18광땡', special: 'KWANG_18' };
  if (bothKwang && m1 === 1 && m2 === 3) return { cat: 4, score: 480, name: '13광땡', special: 'KWANG_13' };

  // 2) 땡 (장땡 10 > 9땡 > ... > 1땡)
  if (m1 === m2) {
    const name = m1 === 10 ? '장땡' : `${m1}땡`;
    return { cat: 3, score: 300 + m1, name, special: 'DDAENG', ddaengRank: m1 };
  }

  // 3) 특수 조합 (중간 족보)
  if (m1 === 1 && m2 === 2) return { cat: 2, score: 260, name: '알리', special: null };
  if (m1 === 1 && m2 === 4) return { cat: 2, score: 250, name: '독사', special: null };
  if (m1 === 1 && m2 === 9) return { cat: 2, score: 240, name: '구삥', special: null };
  if (m1 === 1 && m2 === 10) return { cat: 2, score: 230, name: '장삥', special: null };
  if (m1 === 4 && m2 === 10) return { cat: 2, score: 220, name: '장사', special: null };
  if (m1 === 4 && m2 === 6) return { cat: 2, score: 210, name: '세륙', special: null };

  // 4) 특수 역전패 (암행어사 4열+7열 / 땡잡이 3광+7열)
  const has3Kwang = (a.month === 3 && a.isKwang) || (b.month === 3 && b.isKwang);
  const has7Yul = (a.month === 7 && a.isYul) || (b.month === 7 && b.isYul);
  const has4Yul = (a.month === 4 && a.isYul) || (b.month === 4 && b.isYul);

  if (has4Yul && has7Yul) {
    return { cat: 1, score: 11, name: '암행어사(1끗)', special: 'AMHAENG' };
  }
  if (has3Kwang && has7Yul) {
    return { cat: 1, score: 10, name: '땡잡이(망통)', special: 'DDAENG_HUNTER' };
  }

  // 5) 일반 끗 (0=망통, 9=갑오)
  const kkut = (m1 + m2) % 10;
  const name = kkut === 0 ? '망통(0끗)' : kkut === 9 ? '갑오(9끗)' : `${kkut}끗`;
  return { cat: 1, score: 10 + kkut, name, special: null };
}

// 쇼다운 시 암행어사 / 땡잡이 특수 상성 반영
export function resolveSeotdaShowdown(rankedEntries) {
  const has13or18Kwang = rankedEntries.some(
    (r) => r.ev.special === 'KWANG_13' || r.ev.special === 'KWANG_18',
  );
  const hasNormalDdaeng = rankedEntries.some(
    (r) => r.ev.special === 'DDAENG' && r.ev.ddaengRank >= 1 && r.ev.ddaengRank <= 9,
  );

  const adjusted = rankedEntries.map((r) => {
    let finalScore = r.ev.score;
    let finalLabel = r.ev.name;
    if (r.ev.special === 'AMHAENG' && has13or18Kwang) {
      finalScore = 495;
      finalLabel = '암행어사 (광땡 잡음!)';
    } else if (r.ev.special === 'DDAENG_HUNTER' && hasNormalDdaeng) {
      finalScore = 309.5;
      finalLabel = '땡잡이 (땡 잡음!)';
    }
    return { ...r, finalScore, finalLabel };
  });

  adjusted.sort((a, b) => b.finalScore - a.finalScore);
  return adjusted;
}

export function decideSeotdaBotAction(
  bot,
  currentBet,
  bbAmount,
  { raiseCount = 0, maxRaises = 3 } = {},
) {
  const need = Math.max(0, currentBet - (bot.roundBet || 0));
  const ev = evaluateSeotdaHand(bot.cards);
  const rawStrength =
    ev.cat >= 4 ? 0.96 :
    ev.cat === 3 ? 0.85 :
    ev.cat === 2 ? 0.7 :
    ev.score >= 17 ? 0.55 :
    ev.score >= 14 ? 0.35 : 0.18;
  const strength = Math.min(1, rawStrength + Math.random() * 0.18);
  const allowRaise = raiseCount < maxRaises;

  if (need === 0) {
    if (allowRaise && strength > 0.68 && bot.stack >= bbAmount * 2) {
      return { type: 'RAISE', amount: (bot.roundBet || 0) + bbAmount * 2 };
    }
    return { type: 'CHECK' };
  }

  if (strength < 0.28 && need > bbAmount && bot.style !== 'CALL') {
    return { type: 'FOLD' };
  }

  if (allowRaise && strength > 0.78 && bot.stack > need + bbAmount * 2) {
    return { type: 'RAISE', amount: currentBet + bbAmount * 2 };
  }

  return { type: 'CALL' };
}