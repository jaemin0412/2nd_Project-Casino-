const { createHmac, randomUUID } = require('node:crypto');

function createPokerSettlementReceipt({ userId, variant, wagered, payout }) {
  const secret = process.env.CASINO_SETTLEMENT_SECRET || '';
  const account = Number(userId);
  if (Buffer.byteLength(secret, 'utf8') < 32 || !Number.isSafeInteger(account) || account <= 0
      || !Number.isSafeInteger(wagered) || wagered <= 0
      || !Number.isSafeInteger(payout) || payout < 0) return undefined;

  const payload = Buffer.from(JSON.stringify({
    id: randomUUID(), userId: account, variant, wagered, payout,
  })).toString('base64url');
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  return payload + '.' + signature;
}

module.exports = { createPokerSettlementReceipt };
