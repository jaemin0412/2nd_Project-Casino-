const { createPokerSettlementReceipt } = require('./settlementReceipt');
// realtime-server/src/sockets/roomSocket.js
const { SEVEN_CARD_STREETS, dealOpeningCards, dealNextStreet } = require('./sevenCardDeal');
const { reconcileVoiceRoom } = require('./voiceSocket');
const MAX_SEATS = 5;
const SB = 500;
const BB = 1000;
const ANTE = 500;
const PING_AMOUNT = 1000;
const MAX_RAISES_PER_STREET = 3;
const DISCONNECT_GRACE_MS = 12000;

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

const HWATU_CARDS_META = [
  { id: '1-kwang', month: 1, kind: 'kwang', label: '1월 송학', short: '1광', isKwang: true, isYul: false },
  { id: '1-tti', month: 1, kind: 'tti', label: '1월 홍단', short: '1띠', isKwang: false, isYul: false },
  { id: '2-tti', month: 2, kind: 'tti', label: '2월 홍단', short: '2띠', isKwang: false, isYul: false },
  { id: '2-yul', month: 2, kind: 'yul', label: '2월 매화', short: '2열', isKwang: false, isYul: true },
  { id: '3-kwang', month: 3, kind: 'kwang', label: '3월 벚꽃', short: '3광', isKwang: true, isYul: false },
  { id: '3-tti', month: 3, kind: 'tti', label: '3월 홍단', short: '3띠', isKwang: false, isYul: false },
  { id: '4-tti', month: 4, kind: 'tti', label: '4월 초단', short: '4띠', isKwang: false, isYul: false },
  { id: '4-yul', month: 4, kind: 'yul', label: '4월 흑싸리', short: '4열', isKwang: false, isYul: true },
  { id: '5-tti', month: 5, kind: 'tti', label: '5월 초단', short: '5띠', isKwang: false, isYul: false },
  { id: '5-yul', month: 5, kind: 'yul', label: '5월 난초', short: '5열', isKwang: false, isYul: true },
  { id: '6-tti', month: 6, kind: 'tti', label: '6월 청단', short: '6띠', isKwang: false, isYul: false },
  { id: '6-yul', month: 6, kind: 'yul', label: '6월 모란', short: '6열', isKwang: false, isYul: true },
  { id: '7-tti', month: 7, kind: 'tti', label: '7월 초단', short: '7띠', isKwang: false, isYul: false },
  { id: '7-yul', month: 7, kind: 'yul', label: '7월 홍싸리', short: '7열', isKwang: false, isYul: true },
  { id: '8-kwang', month: 8, kind: 'kwang', label: '8월 공산', short: '8광', isKwang: true, isYul: false },
  { id: '8-yul', month: 8, kind: 'yul', label: '8월 기러기', short: '8열', isKwang: false, isYul: true },
  { id: '9-tti', month: 9, kind: 'tti', label: '9월 청단', short: '9띠', isKwang: false, isYul: false },
  { id: '9-yul', month: 9, kind: 'yul', label: '9월 국화', short: '9열', isKwang: false, isYul: true },
  { id: '10-tti', month: 10, kind: 'tti', label: '10월 청단', short: '10띠', isKwang: false, isYul: false },
  { id: '10-yul', month: 10, kind: 'yul', label: '10월 단풍', short: '10열', isKwang: false, isYul: true },
];

const BOT_PROFILES = [
  { id: 'bot-1', name: '김충만', avatar: '♠', stack: 5000000 },
  { id: 'bot-2', name: '이중해', avatar: '♣', stack: 5000000 },
  { id: 'bot-3', name: '이영광', avatar: '♦', stack: 5000000 },
  { id: 'bot-4', name: '최동완', avatar: '♥', stack: 5000000 },
  { id: 'bot-5', name: '박정훈', avatar: '★', stack: 5000000 },
];

const rooms = new Map();
const socketRooms = new Map();
const roomLocks = new Map();
const botTimers = new Map();
const disconnectTimers = new Map();
const pendingQueueTimers = new Map();

function normalizeGameType(gameType) {
  const upper = String(gameType || 'HOLDEM').toUpperCase();
  if (upper === 'SEOTDA' || upper === '섯다') return 'SEOTDA';
  if (upper === 'SEVEN_CARD' || upper === 'SEVENCARD' || upper === '세븐포커') return 'SEVEN_CARD';
  return 'HOLDEM';
}

function isHandActiveInRoom(room) {
  if (!room || typeof room !== 'object' || !room.game) return false;
  const street = String(room.game.street || room.game.phase || 'IDLE').toUpperCase();
  return !['IDLE', 'WAITING', 'SHOWDOWN', 'FINISHED', 'ENDED'].includes(street);
}

function rankLabel(rank) {
  if (rank === 14) return 'A';
  if (rank === 13) return 'K';
  if (rank === 12) return 'Q';
  if (rank === 11) return 'J';
  return String(rank);
}

function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        id: `${rank}-${suit}`,
        suit,
        rank,
        label: `${rankLabel(rank)}${suit}`,
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function createHwatuDeck() {
  const deck = HWATU_CARDS_META.map((c) => ({
    ...c,
    rank: c.month,
    image: `/images/hwatu/${c.id}.jpg`,
  }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function evalFive(cards) {
  const ranks = cards.map((c) => c.rank).sort((a, b) => b - a);
  const suits = cards.map((c) => c.suit);
  const isFlush = suits.every((s) => s === suits[0]);

  const counts = new Map();
  for (const r of ranks) counts.set(r, (counts.get(r) || 0) + 1);
  const groups = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0]);

  let isStraight = false;
  let straightHigh = 0;
  const uniq = Array.from(new Set(ranks));
  if (uniq.length === 5) {
    if (uniq[0] - uniq[4] === 4) {
      isStraight = true;
      straightHigh = uniq[0];
    } else if (uniq[0] === 14 && uniq[1] === 5 && uniq[4] === 2) {
      isStraight = true;
      straightHigh = 5;
    }
  }

  let cat = 0;
  let name = '하이카드';
  let tie = ranks;

  if (isStraight && isFlush) {
    cat = 8;
    name = straightHigh === 14 ? '로열 스트레이트 플러시' : '스트레이트 플러시';
    tie = [straightHigh];
  } else if (groups[0][1] === 4) {
    cat = 7;
    name = '포카드';
    tie = [groups[0][0], groups[1][0]];
  } else if (groups[0][1] === 3 && groups[1][1] === 2) {
    cat = 6;
    name = '풀하우스';
    tie = [groups[0][0], groups[1][0]];
  } else if (isFlush) {
    cat = 5;
    name = '플러시';
    tie = ranks;
  } else if (isStraight) {
    cat = 4;
    name = '스트레이트';
    tie = [straightHigh];
  } else if (groups[0][1] === 3) {
    cat = 3;
    name = '트리플';
    tie = [groups[0][0], ...groups.slice(1).map((g) => g[0])];
  } else if (groups[0][1] === 2 && groups[1][1] === 2) {
    cat = 2;
    name = '투페어';
    tie = [groups[0][0], groups[1][0], groups[2][0]];
  } else if (groups[0][1] === 2) {
    cat = 1;
    name = '원페어';
    tie = [groups[0][0], ...groups.slice(1).map((g) => g[0])];
  } else {
    tie = ranks;
  }

  let score = cat * 1e10;
  for (let i = 0; i < tie.length; i++) {
    score += tie[i] * Math.pow(15, 4 - i);
  }
  return { cat, name, score };
}

function evaluateBestHand(holeCards = [], boardCards = []) {
  const pool = [...(holeCards || []), ...(boardCards || [])];
  if (pool.length < 5) return { cat: 0, name: '하이카드', score: 0 };
  let best = null;
  const n = pool.length;
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const ev = evalFive([pool[a], pool[b], pool[c], pool[d], pool[e]]);
            if (!best || ev.score > best.score) best = ev;
          }
        }
      }
    }
  }
  return best || { cat: 0, name: '하이카드', score: 0 };
}

function evaluateSeotdaPair(cards = []) {
  if (!Array.isArray(cards) || cards.length < 2) return { score: 0, name: '망통' };
  const [a, b] = cards;
  const m1 = Number(a.month || a.rank || 0);
  const m2 = Number(b.month || b.rank || 0);
  const isKwangA = Boolean(a.isKwang || a.kind === 'kwang');
  const isKwangB = Boolean(b.isKwang || b.kind === 'kwang');
  const isKwangPair = isKwangA && isKwangB;

  if (isKwangPair && ((m1 === 3 && m2 === 8) || (m1 === 8 && m2 === 3))) {
    return { score: 10000, name: '38광땡' };
  }
  if (isKwangPair && ((m1 === 1 && m2 === 8) || (m1 === 8 && m2 === 1))) {
    return { score: 9500, name: '18광땡' };
  }
  if (isKwangPair && ((m1 === 1 && m2 === 3) || (m1 === 3 && m2 === 1))) {
    return { score: 9400, name: '13광땡' };
  }
  if (m1 === m2) {
    return { score: 8000 + m1 * 100, name: m1 === 10 ? '장땡' : `${m1}땡` };
  }
  const pairSet = new Set([m1, m2]);
  if (pairSet.has(1) && pairSet.has(2)) return { score: 7500, name: '알리' };
  if (pairSet.has(1) && pairSet.has(4)) return { score: 7400, name: '독사' };
  if (pairSet.has(1) && pairSet.has(9)) return { score: 7300, name: '구삥' };
  if (pairSet.has(1) && pairSet.has(10)) return { score: 7200, name: '장삥' };
  if (pairSet.has(4) && pairSet.has(10)) return { score: 7100, name: '장사' };
  if (pairSet.has(4) && pairSet.has(6)) return { score: 7000, name: '세륙' };

  const kkeut = (m1 + m2) % 10;
  if (kkeut === 0) return { score: 1000, name: '망통' };
  if (kkeut === 9) return { score: 1900, name: '갑오(9끗)' };
  return { score: 1000 + kkeut * 100, name: `${kkeut}끗` };
}

function getBestSeotdaFromThree(cards = []) {
  if (!Array.isArray(cards) || cards.length <= 2) {
    const ev = evaluateSeotdaPair(cards);
    return { ...ev, pair: cards || [], discardIdx: -1 };
  }
  const combos = [
    { pair: [cards[0], cards[1]], discardIdx: 2 },
    { pair: [cards[0], cards[2]], discardIdx: 1 },
    { pair: [cards[1], cards[2]], discardIdx: 0 },
  ];
  let best = null;
  for (const item of combos) {
    const ev = evaluateSeotdaPair(item.pair);
    if (!best || ev.score > best.ev.score) {
      best = { ev, pair: item.pair, discardIdx: item.discardIdx };
    }
  }
  return { ...best.ev, pair: best.pair, discardIdx: best.discardIdx };
}

function createEmptySeat(seatIndex) {
  return {
    seatIndex,
    type: 'empty',
    socketId: null,
    userId: null,
    nickname: '빈 좌석',
    avatar: '+',
    stack: 0,
    isBot: false,
    isHuman: false,
    isEmpty: true,
    disconnected: false,
    queuedForNextHand: false,
    folded: false,
    acted: false,
    roundBet: 0,
    potContribution: 0,
    handStartStack: 0,
    cards: [],
    discardedCard: null,
    handLabel: '',
    lastAction: '빈 좌석',
  };
}

function createBotSeat(seatIndex, botIdx = 0) {
  const profile = BOT_PROFILES[botIdx % BOT_PROFILES.length];
  return {
    seatIndex,
    type: 'bot',
    socketId: null,
    userId: `${profile.id}-seat-${seatIndex}`,
    nickname: profile.name,
    avatar: profile.avatar,
    stack: profile.stack,
    isBot: true,
    isHuman: false,
    isEmpty: false,
    disconnected: false,
    queuedForNextHand: false,
    folded: false,
    acted: false,
    roundBet: 0,
    potContribution: 0,
    handStartStack: profile.stack,
    cards: [],
    discardedCard: null,
    handLabel: '',
    lastAction: '대기 중',
  };
}

function createHumanSeat(seatIndex, entry, queuedForNextHand = false) {
  const nextStack = Math.max(0, Number(entry.stack ?? 0));
  return {
    seatIndex,
    type: 'human',
    socketId: entry.socketId,
    userId: String(entry.userId),
    nickname: entry.nickname || 'PLAYER',
    avatar: entry.avatar || '★',
    stack: nextStack,
    isBot: false,
    isHuman: true,
    isEmpty: false,
    disconnected: false,
    queuedForNextHand,
    folded: queuedForNextHand,
    acted: queuedForNextHand,
    roundBet: 0,
    potContribution: 0,
    handStartStack: nextStack,
    cards: [],
    discardedCard: null,
    handLabel: '',
    lastAction: queuedForNextHand ? '대기중...' : '착석 완료',
  };
}

function createInitialGameState() {
  return {
    street: 'IDLE',
    phase: 'IDLE',
    roundNumber: 0,
    currentBet: 0,
    lastRaiseAmount: BB,
    dealerIdx: 0,
    firstActorIdx: -1,
    activeTurnIdx: -1,
    raiseCount: 0,
    deck: [],
    communityCards: [],
    logs: [],
    winnerShowcase: null,
    resultBanner: null,
    settlements: [],
  };
}

function getOrCreateRoom(roomId, gameType = 'HOLDEM', defaultAiCount = 1) {
  const key = String(roomId || 'default-room');
  let room = rooms.get(key);
  if (room) {
    if (room.seats.length > MAX_SEATS) {
      room.seats = room.seats.slice(0, MAX_SEATS).map((s, i) => ({ ...s, seatIndex: i }));
    }
    if (!Array.isArray(room.pendingQueue)) room.pendingQueue = [];
    if (!room.gameType) room.gameType = normalizeGameType(gameType);
    if (!room.game) room.game = createInitialGameState();
    return room;
  }

  const parsedAi = Number(defaultAiCount);
  const aiCount = Math.max(
    0,
    Math.min(MAX_SEATS - 1, Number.isFinite(parsedAi) ? Math.floor(parsedAi) : 1),
  );
  const seats = Array.from({ length: MAX_SEATS }, (_, idx) =>
    idx < aiCount ? createBotSeat(idx, idx) : createEmptySeat(idx),
  );

  room = {
    roomId: key,
    gameType: normalizeGameType(gameType),
    aiCount,
    handNo: 0,
    seats,
    pendingQueue: [],
    game: createInitialGameState(),
    updatedAt: Date.now(),
  };
  rooms.set(key, room);
  return room;
}

function enqueuePendingHuman(room, entry) {
  if (!Array.isArray(room.pendingQueue)) room.pendingQueue = [];
  const idx = room.pendingQueue.findIndex(
    (q) => q.userId === String(entry.userId) || q.socketId === entry.socketId,
  );
  const normalized = {
    socketId: entry.socketId,
    userId: String(entry.userId),
    nickname: entry.nickname || 'PLAYER',
    avatar: entry.avatar || '★',
    stack: Math.max(0, Number(entry.stack ?? 0)),
    preferredSeat: Number.isInteger(Number(entry.preferredSeat)) ? Number(entry.preferredSeat) : -1,
    status: '대기중...',
    enqueuedAt: Date.now(),
  };
  if (idx >= 0) room.pendingQueue[idx] = { ...room.pendingQueue[idx], ...normalized };
  else room.pendingQueue.push(normalized);
}

function removeFromPendingQueue(room, socketId, userId = null) {
  if (!Array.isArray(room.pendingQueue) || room.pendingQueue.length === 0) return false;
  const before = room.pendingQueue.length;
  room.pendingQueue = room.pendingQueue.filter((q) => {
    const matchSocket = socketId && q.socketId === socketId;
    const matchUser = userId && q.userId === String(userId);
    return !(matchSocket || matchUser);
  });
  return room.pendingQueue.length !== before;
}

function findEvictableBotSeatIndex(room, preferredSeat = -1) {
  if (
    preferredSeat >= 0 &&
    preferredSeat < MAX_SEATS &&
    room.seats[preferredSeat]?.type === 'bot'
  ) {
    return preferredSeat;
  }
  for (let i = MAX_SEATS - 1; i >= 0; i--) {
    if (room.seats[i]?.type === 'bot') return i;
  }
  return -1;
}

function reconcilePendingQueueBeforeHand(room) {
  if (!Array.isArray(room.pendingQueue) || room.pendingQueue.length === 0) return false;
  let changed = false;

  while (room.pendingQueue.length > 0) {
    const nextHuman = room.pendingQueue[0];
    const alreadySeated = room.seats.some((s) => s.type === 'human' && s.userId === nextHuman.userId);
    if (alreadySeated) {
      room.pendingQueue.shift();
      changed = true;
      continue;
    }

    let targetIdx = -1;
    if (
      nextHuman.preferredSeat >= 0 &&
      nextHuman.preferredSeat < MAX_SEATS &&
      room.seats[nextHuman.preferredSeat]?.isEmpty
    ) {
      targetIdx = nextHuman.preferredSeat;
    } else {
      targetIdx = room.seats.findIndex((s) => s?.isEmpty);
    }

    if (targetIdx === -1) {
      const botIdx = findEvictableBotSeatIndex(room, nextHuman.preferredSeat);
      if (botIdx === -1) break;
      targetIdx = botIdx;
      pushRoomLog(room, `AI ${room.seats[botIdx].nickname} 퇴장 · ${nextHuman.nickname} 입장`);
    }

    room.pendingQueue.shift();
    room.seats[targetIdx] = createHumanSeat(targetIdx, nextHuman, false);
    changed = true;
  }

  room.aiCount = room.seats.filter((s) => s.type === 'bot').length;
  if (changed) room.updatedAt = Date.now();
  return changed;
}

function clearBotTimer(roomId) {
  const key = String(roomId);
  const t = botTimers.get(key);
  if (t) {
    clearTimeout(t);
    botTimers.delete(key);
  }
}

function clearPendingQueueTimer(roomId) {
  const key = String(roomId);
  const t = pendingQueueTimers.get(key);
  if (t) {
    clearTimeout(t);
    pendingQueueTimers.delete(key);
  }
}

function clearDisconnectTimer(roomId, userId) {
  const key = `${roomId}:${userId}`;
  const timer = disconnectTimers.get(key);
  if (timer) {
    clearTimeout(timer);
    disconnectTimers.delete(key);
  }
}

function serializeTableStateForSocket(room, viewerSocketId) {
  const revealAll = room.game.street === 'SHOWDOWN';
  const totalPot = room.seats.reduce((sum, s) => sum + (s.potContribution || 0), 0);
  const handLocked = isHandActiveInRoom(room);
  const pendingQueue = Array.isArray(room.pendingQueue) ? room.pendingQueue : [];
  const viewerWaiting = pendingQueue.find((q) => q.socketId === viewerSocketId) || null;

  return {
    roomId: room.roomId,
    gameType: room.gameType,
    maxSeats: MAX_SEATS,
    aiCount: room.aiCount,
    handNo: room.handNo,
    totalPot,
    handLocked,
    waitingPlayers: pendingQueue.map((q) => ({
      userId: q.userId,
      nickname: q.nickname,
      avatar: q.avatar,
      status: '대기중...',
    })),
    viewerWaiting: viewerWaiting
      ? {
          userId: viewerWaiting.userId,
          nickname: viewerWaiting.nickname,
          status: '대기중...',
        }
      : null,
    game: {
      street: room.game.street,
      phase: room.game.phase || room.game.street,
      roundNumber: room.game.roundNumber,
      currentBet: room.game.currentBet,
      lastRaiseAmount: room.game.lastRaiseAmount || BB,
      dealerIdx: room.game.dealerIdx,
      firstActorIdx: room.game.firstActorIdx,
      activeTurnIdx: room.game.activeTurnIdx,
      communityCards: room.game.communityCards,
      logs: room.game.logs.slice(0, 30),
      winnerShowcase: room.game.winnerShowcase,
      resultBanner: room.game.resultBanner,
      settlements: room.game.settlements.map(({ receipt, ...settlement }) =>
        settlement.socketId === viewerSocketId ? { ...settlement, receipt } : settlement
      ),
    },
    seats: room.seats.map((s) => {
      const isOwner = s.type === 'human' && s.socketId === viewerSocketId;
      const cards = (s.cards || []).map((c, i) => {
        if (isOwner || revealAll) return c;
        if (room.gameType === 'SEVEN_CARD' && c?.open) return c;
        return { id: `hidden-${s.seatIndex}-${i}`, hidden: true };
      });
      return {
        ...s,
        lastAction: s.isBot ? '대기 중' : s.lastAction,
        cards,
      };
    }),
    updatedAt: room.updatedAt,
  };
}

function emitRoomState(io, room) {
  reconcileVoiceRoom(room.roomId);
  const roomName = `room:${room.roomId}`;
  const socketsInRoom = io.sockets.adapter.rooms.get(roomName);
  if (!socketsInRoom) return;
  for (const sid of socketsInRoom) {
    io.to(sid).emit('table:state', serializeTableStateForSocket(room, sid));
  }
}

function withRoomLock(roomId, fn) {
  const key = String(roomId);
  const prev = roomLocks.get(key) || Promise.resolve();
  const run = async () => fn();
  const next = prev.then(run, run);
  roomLocks.set(
    key,
    next.catch((err) => {
      console.error(`[ROOM LOCK ERROR][${key}]`, err);
    }),
  );
  return next;
}

function trackSocketRoom(socketId, roomId) {
  let set = socketRooms.get(socketId);
  if (!set) {
    set = new Set();
    socketRooms.set(socketId, set);
  }
  set.add(String(roomId));
}

function untrackSocketRoom(socketId, roomId) {
  const set = socketRooms.get(socketId);
  if (!set) return;
  set.delete(String(roomId));
  if (set.size === 0) socketRooms.delete(socketId);
}

function cleanupGhostRoomIfNoHumans(room) {
  if (!room) return false;
  const connectedHumans = (room.seats || []).filter(
    (s) => s && s.type === 'human' && !s.disconnected,
  );
  if (connectedHumans.length > 0) return false;

  const hadActiveHand = isHandActiveInRoom(room);
  clearBotTimer(room.roomId);
  clearPendingQueueTimer(room.roomId);

  if (!hadActiveHand && room.game?.activeTurnIdx === -1) {
    return false;
  }

  room.game = createInitialGameState();
  for (const s of room.seats || []) {
    if (!s || s.isEmpty) continue;
    s.cards = [];
    s.discardedCard = null;
    s.handLabel = '';
    s.folded = false;
    s.acted = false;
    s.roundBet = 0;
    s.potContribution = 0;
    s.queuedForNextHand = false;
    if (s.isBot) s.lastAction = '대기 중';
  }
  room.updatedAt = Date.now();
  return true;
}

function startSeotdaFinalBetting(io, room) {
  room.game.street = 'BETTING_FINAL';
  room.game.phase = 'BETTING_FINAL';
  room.game.currentBet = 0;
  room.game.raiseCount = 0;
  room.game.lastRaiseAmount = BB;
  for (const s of room.seats) {
    s.roundBet = 0;
    s.acted = s.isEmpty || s.folded || s.stack <= 0;
  }
  const nextIdx = findNextActor(room, room.game.dealerIdx);
  room.game.firstActorIdx = nextIdx;
  room.game.activeTurnIdx = nextIdx;
  room.updatedAt = Date.now();
  if (nextIdx === -1) {
    runShowdown(io, room);
    return;
  }
  emitRoomState(io, room);
  scheduleBotTurnIfNeeded(io, room);
}

function releaseUserSeatsInRoom(io, room, socketId, userId = null) {
  let changed = removeFromPendingQueue(room, socketId, userId);
  const handActive = isHandActiveInRoom(room);
  let activeTurnReleasedIdx = -1;
  let releasedDuringHand = false;

  for (const seat of room.seats) {
    const matchSocket = socketId && seat.socketId === socketId;
    const matchUser = userId && seat.userId === String(userId);
    if (seat.type === 'human' && (matchSocket || matchUser)) {
      if (room.game.firstActorIdx === seat.seatIndex) {
        room.game.firstActorIdx = -1;
      }
      clearDisconnectTimer(room.roomId, seat.userId);
      const carriedPot = handActive ? Number(seat.potContribution || 0) : 0;
      if (handActive) {
        releasedDuringHand = true;
        if (room.game.activeTurnIdx === seat.seatIndex) {
          activeTurnReleasedIdx = seat.seatIndex;
        }
      }
      const restoreBot = room.aiCount > room.seats.filter((s) => s.type === 'bot').length;
      const replacement = restoreBot
        ? createBotSeat(seat.seatIndex, seat.seatIndex)
        : createEmptySeat(seat.seatIndex);
      if (handActive) {
        replacement.potContribution = carriedPot;
        replacement.folded = true;
        replacement.acted = true;
      }
      room.seats[seat.seatIndex] = replacement;
      changed = true;
    }
  }

  // 접속 중인 사람이 0명이면 고스트 라운드 즉시 정리
  if (cleanupGhostRoomIfNoHumans(room)) {
    return { changed: true, emitted: false };
  }

  if (releasedDuringHand && isHandActiveInRoom(room)) {
    const alive = room.seats.filter((item) => !item.isEmpty && !item.folded);
    if (alive.length === 1) {
      finishHandWithWinners(io, room, [alive[0]], `${alive[0].nickname} 승리`, false);
      return { changed: true, emitted: true };
    }
    if (alive.length === 0) {
      room.game = createInitialGameState();
      room.updatedAt = Date.now();
      return { changed: true, emitted: false };
    }

    if (room.gameType === 'SEOTDA' && room.game.street === 'DISCARD_ONE') {
      const stillWaitingHuman = room.seats.find(
        (s) => s.isHuman && !s.folded && !s.disconnected && (s.cards?.length || 0) >= 3,
      );
      if (stillWaitingHuman) {
        room.game.activeTurnIdx = stillWaitingHuman.seatIndex;
        room.updatedAt = Date.now();
        return { changed: true, emitted: false };
      }
      startSeotdaFinalBetting(io, room);
      return { changed: true, emitted: true };
    }

    if (activeTurnReleasedIdx >= 0) {
      const nextIdx = findNextActor(room, activeTurnReleasedIdx);
      if (nextIdx !== -1) {
        room.game.activeTurnIdx = nextIdx;
        room.updatedAt = Date.now();
        emitRoomState(io, room);
        scheduleBotTurnIfNeeded(io, room);
      } else {
        advanceStreet(io, room);
      }
      return { changed: true, emitted: true };
    }
  }

  if (changed) room.updatedAt = Date.now();
  return { changed, emitted: false };
}

function pushRoomLog(room, msg) {
  room.game.logs = [msg, ...(room.game.logs || [])].slice(0, 40);
}

function findNextActor(room, fromIdx) {
  const n = room.seats.length;
  for (let step = 1; step <= n; step++) {
    const idx = (fromIdx + step) % n;
    const s = room.seats[idx];
    if (!s.isEmpty && !s.folded && s.stack > 0 && (!s.acted || s.roundBet < room.game.currentBet)) {
      return idx;
    }
  }
  return -1;
}

function finishHandWithWinners(io, room, winners, summary, revealAll) {
  clearBotTimer(room.roomId);
  clearPendingQueueTimer(room.roomId);
  if (!Array.isArray(winners) || winners.length === 0) return;

  const pot = room.seats.reduce((sum, s) => sum + (s.potContribution || 0), 0);
  const each = Math.floor(pot / winners.length);
  const rem = pot - each * winners.length;

  winners.forEach((w, i) => {
    const gained = each + (i === 0 ? rem : 0);
    w.stack += gained;
    w.lastAction = w.isBot ? '대기 중' : `WIN +${gained.toLocaleString()}`;
  });

  room.game.activeTurnIdx = -1;
  room.game.street = revealAll ? 'SHOWDOWN' : 'FINISHED';
  room.game.phase = room.game.street;

  const settlements = room.seats
    .filter((s) => s.type === 'human')
    .map((s) => {
      const delta = Number(s.stack || 0) - Number(s.handStartStack || 0);
      const wagered = Number(s.potContribution || 0);
      return {
        socketId: s.socketId,
        userId: s.userId,
        seatIndex: s.seatIndex,
        nickname: s.nickname,
        delta,
        handNo: room.handNo,
        receipt: createPokerSettlementReceipt({
          userId: s.userId, variant: room.gameType, wagered, payout: wagered + delta,
        }),
      };
    });

  const primary = winners[0];
  room.game.winnerShowcase = {
    winnerName: winners.map((w) => w.nickname).join(' & '),
    handLabel: primary?.handLabel || '다이 승리',
    pot,
    cards: revealAll && primary ? primary.cards : [],
  };
  room.game.resultBanner = {
    title: `${room.game.winnerShowcase.winnerName} 승리`,
    subtitle: summary,
    pot,
  };
  room.game.settlements = settlements;
  room.updatedAt = Date.now();
  emitRoomState(io, room);

  const departingSeats = room.seats.filter(seat => seat.type === 'human' && seat.exitAfterHand);
  for (const seat of departingSeats) {
    clearDisconnectTimer(room.roomId, seat.userId);
    room.seats[seat.seatIndex] = createEmptySeat(seat.seatIndex);
    const playerSocket = io.sockets.sockets.get(seat.socketId);
    playerSocket?.emit('table:exitReady', { roomId: room.roomId });
    playerSocket?.leave(`room:${room.roomId}`);
    untrackSocketRoom(seat.socketId, room.roomId);
  }
  if (departingSeats.length) emitRoomState(io, room);

  if (room.pendingQueue?.length > 0) {
    const finishedHandNo = room.handNo;
    const timer = setTimeout(() => {
      pendingQueueTimers.delete(room.roomId);
      withRoomLock(room.roomId, () => {
        const targetRoom = rooms.get(room.roomId);
        if (!targetRoom || targetRoom.handNo !== finishedHandNo) return;
        if (isHandActiveInRoom(targetRoom)) return;
        if (reconcilePendingQueueBeforeHand(targetRoom)) {
          emitRoomState(io, targetRoom);
        }
      });
    }, 1500);
    pendingQueueTimers.set(room.roomId, timer);
  }
}

function runShowdown(io, room) {
  const alive = room.seats.filter((s) => !s.isEmpty && !s.folded);
  if (alive.length === 0) return;

  let ranked;
  if (room.gameType === 'SEOTDA') {
    ranked = alive
      .map((s) => {
        const pair = s.cards.length >= 3 ? getBestSeotdaFromThree(s.cards).pair : s.cards;
        s.cards = pair;
        const ev = evaluateSeotdaPair(pair);
        s.handLabel = ev.name;
        return { seat: s, ev };
      })
      .sort((a, b) => b.ev.score - a.ev.score);
  } else {
    ranked = alive
      .map((s) => {
        const ev = evaluateBestHand(s.cards, room.game.communityCards);
        s.handLabel = ev.name;
        return { seat: s, ev };
      })
      .sort((a, b) => b.ev.score - a.ev.score);
  }

  const topScore = ranked[0].ev.score;
  const winners = ranked.filter((r) => r.ev.score === topScore).map((r) => r.seat);
  const label = winners.map((w) => `${w.nickname} [${w.handLabel}]`).join(', ');
  pushRoomLog(room, `쇼다운 승자: ${label}`);
  finishHandWithWinners(io, room, winners, label, true);
}

function scheduleBotTurnIfNeeded(io, room) {
  clearBotTimer(room.roomId);
  if (room.game.street === 'DISCARD_ONE') return;
  const idx = room.game.activeTurnIdx;
  if (idx < 0 || !isHandActiveInRoom(room)) return;
  const actor = room.seats[idx];
  if (!actor || !actor.isBot || actor.isEmpty || actor.folded) return;

  const scheduledHandNo = room.handNo;
  const timer = setTimeout(() => {
    botTimers.delete(room.roomId);
    withRoomLock(room.roomId, () => {
      const currentRoom = rooms.get(room.roomId);
      if (
        !currentRoom ||
        currentRoom.handNo !== scheduledHandNo ||
        !isHandActiveInRoom(currentRoom) ||
        currentRoom.game.activeTurnIdx !== idx
      ) {
        return;
      }
      const bot = currentRoom.seats[idx];
      if (!bot || !bot.isBot || bot.folded) return;

      const need = Math.max(0, currentRoom.game.currentBet - (bot.roundBet || 0));
      let type = 'CHECK';
      if (need > 0) {
        type = Math.random() < 0.12 && bot.stack > need * 2 ? 'FOLD' : 'CALL';
      } else if (
        currentRoom.game.raiseCount < MAX_RAISES_PER_STREET &&
        bot.stack > BB * 4 &&
        Math.random() < 0.18
      ) {
        type = currentRoom.gameType === 'SEOTDA' ? 'PING' : 'RAISE';
      }
      applyGameAction(io, currentRoom, idx, type, currentRoom.game.currentBet + BB);
    });
  }, 650);

  botTimers.set(room.roomId, timer);
}

function enterSeotdaDiscardStage(io, room) {
  for (const s of room.seats) {
    if (!s.isEmpty && !s.folded && s.cards.length < 3 && room.game.deck.length > 0) {
      s.cards.push(room.game.deck.pop());
    }
    if (!s.isEmpty && !s.folded && s.isBot) {
      const best = getBestSeotdaFromThree(s.cards);
      s.discardedCard = s.cards[best.discardIdx] || null;
      s.cards = best.pair;
      s.handLabel = best.name;
    }
  }

  const humanWaiter = room.seats.find(
    (s) => s.isHuman && !s.folded && !s.disconnected && (s.cards?.length || 0) >= 3,
  );
  if (humanWaiter) {
    room.game.street = 'DISCARD_ONE';
    room.game.phase = 'DISCARD_ONE';
    room.game.activeTurnIdx = humanWaiter.seatIndex;
    pushRoomLog(room, '3번째 패 배분 완료 · 3장 중 버릴 1장을 선택하세요');
    room.updatedAt = Date.now();
    emitRoomState(io, room);
    return;
  }

  startSeotdaFinalBetting(io, room);
}

function advanceStreet(io, room) {
  room.game.raiseCount = 0;
  room.game.currentBet = 0;
  room.game.lastRaiseAmount = BB;
  for (const s of room.seats) {
    s.roundBet = 0;
    s.acted = s.isEmpty || s.folded || s.stack <= 0;
  }

  if (room.gameType === 'SEOTDA') {
    if (room.game.street === 'BETTING_1') {
      enterSeotdaDiscardStage(io, room);
      return;
    }
    runShowdown(io, room);
    return;
  }

  if (room.gameType === 'SEVEN_CARD') {
    if (dealNextStreet(room.game, room.seats)) {
      pushRoomLog(room, `${room.game.street} 스트리트 카드 배분`);
    } else {
      runShowdown(io, room);
      return;
    }
  } else {
    if (room.game.street === 'PREFLOP') {
      room.game.street = 'FLOP';
      room.game.roundNumber = 2;
      room.game.communityCards = [
        room.game.deck.pop(),
        room.game.deck.pop(),
        room.game.deck.pop(),
      ];
      pushRoomLog(room, `FLOP: ${room.game.communityCards.map((c) => c.label).join(' ')}`);
    } else if (room.game.street === 'FLOP') {
      room.game.street = 'TURN';
      room.game.roundNumber = 3;
      const c = room.game.deck.pop();
      room.game.communityCards.push(c);
      pushRoomLog(room, `TURN: ${c.label}`);
    } else if (room.game.street === 'TURN') {
      room.game.street = 'RIVER';
      room.game.roundNumber = 4;
      const c = room.game.deck.pop();
      room.game.communityCards.push(c);
      pushRoomLog(room, `RIVER: ${c.label}`);
    } else {
      runShowdown(io, room);
      return;
    }
    room.game.phase = room.game.street;
  }

  const nextIdx = findNextActor(room, room.game.dealerIdx);
  room.game.firstActorIdx = nextIdx;
  if (nextIdx === -1) {
    advanceStreet(io, room);
    return;
  }
  room.game.activeTurnIdx = nextIdx;
  room.updatedAt = Date.now();
  emitRoomState(io, room);
  scheduleBotTurnIfNeeded(io, room);
}

function applyGameAction(io, room, idx, type, raiseTo = 0) {
  const s = room.seats[idx];
  if (!s || s.isEmpty || s.folded) return { ok: false, reason: 'INVALID_ACTOR' };
  const totalPot = room.seats.reduce((sum, item) => sum + (item.potContribution || 0), 0);
  const need = Math.max(0, room.game.currentBet - (s.roundBet || 0));

  if (type === 'CHECK' && need > 0) {
    return { ok: false, reason: 'CALL_REQUIRED' };
  }

  if (type === 'FOLD') {
    s.folded = true;
    s.acted = true;
    s.lastAction = s.isBot ? '대기 중' : '폴드';
    pushRoomLog(room, `${s.nickname} 다이/폴드`);
  } else if (type === 'CHECK') {
    s.acted = true;
    s.lastAction = s.isBot ? '대기 중' : '체크';
    pushRoomLog(room, `${s.nickname} 체크`);
  } else if (type === 'CALL') {
    const pay = Math.min(s.stack, need);
    s.stack -= pay;
    s.roundBet += pay;
    s.potContribution += pay;
    s.acted = true;
    s.lastAction = s.isBot
      ? '대기 중'
      : s.stack === 0
        ? `ALL-IN ${pay.toLocaleString()}`
        : `콜 ${pay.toLocaleString()}`;
    pushRoomLog(room, `${s.nickname} 콜 ${pay.toLocaleString()}`);
  } else if (['RAISE', 'PING', 'DDADANG', 'HALF', 'ALLIN'].includes(type)) {
    const maxBet = (s.roundBet || 0) + s.stack;
    let target = Number(raiseTo) || room.game.currentBet + BB;
    if (type === 'PING') {
      target = Math.min(maxBet, Math.max(room.game.currentBet, 0) + PING_AMOUNT);
    } else if (type === 'DDADANG') {
      const base = Math.max(BB, Number(room.game.lastRaiseAmount || BB));
      target = Math.min(maxBet, Math.max(room.game.currentBet, 0) + base * 2);
    } else if (type === 'HALF') {
      const halfAmt = Math.max(BB, Math.floor(totalPot / 2));
      target = Math.min(maxBet, Math.max(room.game.currentBet, 0) + halfAmt);
    } else if (type === 'ALLIN') {
      target = maxBet;
    } else {
      target = Math.min(maxBet, Math.max(room.game.currentBet + BB, target));
    }

    const diff = Math.max(0, target - (s.roundBet || 0));
    s.stack -= diff;
    s.roundBet = target;
    s.potContribution += diff;
    if (target > room.game.currentBet) {
      room.game.lastRaiseAmount = Math.max(BB, target - room.game.currentBet);
      room.game.currentBet = target;
      room.game.raiseCount += 1;
      room.seats.forEach((other, oIdx) => {
        if (
          oIdx !== idx &&
          !other.isEmpty &&
          !other.folded &&
          !other.disconnected &&
          other.stack > 0
        ) {
          other.acted = false;
        }
      });
    }
    s.acted = true;
    s.lastAction = s.isBot
      ? '대기 중'
      : s.stack === 0
        ? `ALL-IN ${target.toLocaleString()}`
        : `${type} ${target.toLocaleString()}`;
    pushRoomLog(room, `${s.nickname} ${type} ${target.toLocaleString()}`);
  } else {
    return { ok: false, reason: 'UNKNOWN_ACTION' };
  }

  const alive = room.seats.filter((item) => !item.isEmpty && !item.folded);
  if (alive.length === 1) {
    pushRoomLog(room, `${alive[0].nickname} 승리`);
    finishHandWithWinners(io, room, [alive[0]], `${alive[0].nickname} 승리`, false);
    return { ok: true };
  }

  const nextIdx = findNextActor(room, idx);
    if (nextIdx !== -1) {
    if (room.game.firstActorIdx === -1) room.game.firstActorIdx = nextIdx;
    room.game.activeTurnIdx = nextIdx;
    room.updatedAt = Date.now();
    emitRoomState(io, room);
    scheduleBotTurnIfNeeded(io, room);
  } else {
    advanceStreet(io, room);
  }
  return { ok: true };
}

function resetRoomForGameTypeSwitch(room, nextType) {
  clearBotTimer(room.roomId);
  clearPendingQueueTimer(room.roomId);
  room.gameType = nextType;
  room.pendingQueue = [];
  room.game = createInitialGameState();

  for (const s of room.seats) {
    if (!s || s.isEmpty) continue;
    s.cards = [];
    s.discardedCard = null;
    s.handLabel = '';
    s.folded = false;
    s.acted = false;
    s.roundBet = 0;
    s.potContribution = 0;
    s.queuedForNextHand = false;
    s.lastAction = s.isBot ? '대기 중' : '착석 완료';
  }
  room.updatedAt = Date.now();
}

function startRoomHand(io, room) {
  if (isHandActiveInRoom(room)) {
    return { ok: false, reason: 'HAND_ALREADY_IN_PROGRESS' };
  }

  clearBotTimer(room.roomId);
  clearPendingQueueTimer(room.roomId);
  reconcilePendingQueueBeforeHand(room);

  for (const s of room.seats) {
    if (s.isEmpty) {
      s.cards = [];
      s.discardedCard = null;
      s.folded = true;
      s.acted = true;
      s.roundBet = 0;
      s.potContribution = 0;
      s.handLabel = '';
      s.queuedForNextHand = false;
      s.lastAction = '빈 좌석';
      continue;
    }
    s.queuedForNextHand = false;
    if (s.isBot && s.stack < BB) s.stack = 5000000;
    s.cards = [];
    s.discardedCard = null;
    s.folded = s.stack <= 0 || s.disconnected;
    s.acted = s.folded;
    s.roundBet = 0;
    s.potContribution = 0;
    s.handLabel = '';
    s.handStartStack = s.stack;
    s.lastAction = s.disconnected ? '재접속 대기' : s.folded ? '시드 부족' : '대기 중';
  }

  const playable = room.seats.filter((s) => !s.isEmpty && !s.folded && !s.disconnected);
  if (playable.length < 2) {
    room.game.street = 'IDLE';
    room.game.phase = 'IDLE';
    room.game.activeTurnIdx = -1;
    room.game.resultBanner = null;
    room.game.winnerShowcase = null;
    room.game.settlements = [];
    room.updatedAt = Date.now();
    emitRoomState(io, room);
    return { ok: false, reason: 'NOT_ENOUGH_PLAYERS' };
  }

  room.handNo += 1;
  const deck = room.gameType === 'SEOTDA' ? createHwatuDeck() : createDeck();
  const n = room.seats.length;
  let dealer = (room.handNo - 1) % n;
  for (let i = 0; i < n; i++) {
    const cand = (dealer + i) % n;
    if (!room.seats[cand].isEmpty) {
      dealer = cand;
      break;
    }
  }

  const activeOrder = [];
  for (let step = 1; step <= n; step++) {
    const idx = (dealer + step) % n;
    if (!room.seats[idx].isEmpty && !room.seats[idx].folded) activeOrder.push(idx);
  }

  const postBlind = (idx, amount, tag) => {
    const s = room.seats[idx];
    const pay = Math.min(s.stack, amount);
    s.stack -= pay;
    s.roundBet = room.gameType === 'HOLDEM' ? pay : 0;
    s.potContribution = pay;
    s.lastAction = s.isBot ? '대기 중' : `${tag} ${pay.toLocaleString()}`;
  };

  if (room.gameType === 'HOLDEM') {
    postBlind(activeOrder[0], SB, 'SB');
    postBlind(activeOrder[1], BB, 'BB');
    for (const s of room.seats) {
      if (!s.isEmpty && !s.folded) s.cards = [deck.pop(), deck.pop()];
    }
  } else if (room.gameType === 'SEOTDA') {
    for (const idx of activeOrder) postBlind(idx, ANTE, 'ANTE');
    for (const s of room.seats) {
      if (!s.isEmpty && !s.folded) s.cards = [deck.pop(), deck.pop()];
    }
  } else {
    for (const idx of activeOrder) postBlind(idx, ANTE, 'ANTE');
    dealOpeningCards(deck, room.seats, activeOrder);
  }

  const firstActor =
    room.gameType === 'HOLDEM' ? findNextActor(room, activeOrder[1]) : findNextActor(room, dealer);
  const startStreet =
    room.gameType === 'HOLDEM' ? 'PREFLOP' : room.gameType === 'SEOTDA' ? 'BETTING_1' : SEVEN_CARD_STREETS[0];

  room.game = {
    street: startStreet,
    phase: startStreet,
    roundNumber: 1,
    currentBet: room.gameType === 'HOLDEM' ? BB : 0,
    lastRaiseAmount: BB,
    dealerIdx: dealer,
    firstActorIdx: firstActor,
    activeTurnIdx: firstActor,
    raiseCount: 0,
    deck,
    communityCards: [],
    logs: [
      `--- 핸드 #${room.handNo} (${room.gameType} · ${startStreet}) ---`,
      ...(room.game.logs || []),
    ].slice(0, 40),
    winnerShowcase: null,
    resultBanner: null,
    settlements: [],
  };

  room.updatedAt = Date.now();
  if (firstActor === -1) {
    advanceStreet(io, room);
    return { ok: true };
  }
  emitRoomState(io, room);
  scheduleBotTurnIfNeeded(io, room);
  return { ok: true };
}

module.exports = (io, socket) => {
  socket.on('room:join', ({ roomId, user, gameType, aiCount } = {}) => {
    if (!roomId) return;
    const key = String(roomId);
    withRoomLock(key, () => {
      const room = getOrCreateRoom(key, gameType, aiCount);
      socket.join(`room:${key}`);
      trackSocketRoom(socket.id, key);
      if (key === 'holdem-room-1:' + room.gameType) {
        const previousRoom = socket.data.pokerVoiceRoom;
        socket.data.pokerVoiceRoom = key;
        if (previousRoom && previousRoom !== key) reconcileVoiceRoom(previousRoom);
      }

      const userId = user?.userId ?? user?.id;
      if (userId != null) {
        clearDisconnectTimer(key, String(userId));
        const existingSeat = room.seats.find(
          (s) => s.type === 'human' && s.userId === String(userId),
        );
        if (existingSeat) {
          existingSeat.socketId = socket.id;
          existingSeat.disconnected = false;
          if (user?.nickname) existingSeat.nickname = user.nickname;
        }
        const queued = room.pendingQueue.find((q) => q.userId === String(userId));
        cleanupGhostRoomIfNoHumans(room);
        if (queued) queued.socketId = socket.id;
        
      }

      io.to(`room:${key}`).emit('room:userJoined', { socketId: socket.id, user });
      emitRoomState(io, room);
    });
  });

  socket.on('room:leave', ({ roomId, userId } = {}) => {
    if (!roomId) return;
    const key = String(roomId);
    socket.leave(`room:${key}`);
    untrackSocketRoom(socket.id, key);
    reconcileVoiceRoom(key);
    withRoomLock(key, () => {
      const room = rooms.get(key);
      if (room) {
        const { changed, emitted } = releaseUserSeatsInRoom(io, room, socket.id, userId);
        if (changed && !emitted) emitRoomState(io, room);
      }
      io.to(`room:${key}`).emit('room:userLeft', { socketId: socket.id, userId });
    });
  });

  socket.on('room:chat', ({ roomId, nickname, message } = {}) => {
    if (!roomId || !message) return;
    io.to(`room:${roomId}`).emit('room:chatMessage', { nickname, message, timestamp: Date.now() });
  });

  socket.on('table:sync', ({ roomId, gameType, aiCount } = {}) => {
    if (!roomId) return;
    const room = getOrCreateRoom(String(roomId), gameType, aiCount);
    socket.emit('table:state', serializeTableStateForSocket(room, socket.id));
  });

  socket.on('table:setGameType', ({ roomId, gameType } = {}, ack) => {
    const reply = (res) => {
      if (typeof ack === 'function') ack(res);
    };
    if (!roomId) return reply({ ok: false, reason: 'INVALID_ROOM' });
    const key = String(roomId);
    withRoomLock(key, () => {
      const room = getOrCreateRoom(key, gameType);
      const nextType = normalizeGameType(gameType);

      if (room.gameType === nextType) {
        return reply({ ok: true, gameType: room.gameType, unchanged: true });
      }

      if (isHandActiveInRoom(room)) {
        socket.emit('table:error', {
          code: 'HAND_IN_PROGRESS',
          message: '라운드 진행 중에는 게임 모드를 변경할 수 없습니다.',
        });
        return reply({
          ok: false,
          code: 'HAND_IN_PROGRESS',
          reason: '라운드 진행 중에는 게임 모드를 변경할 수 없습니다.',
          currentGameType: room.gameType,
        });
      }

      resetRoomForGameTypeSwitch(room, nextType);
      emitRoomState(io, room);
      reply({ ok: true, gameType: room.gameType });
    });
  });

  socket.on('table:sit', (payload = {}, ack) => {
    const reply = (res) => {
      if (typeof ack === 'function') ack(res);
    };
    const {
      roomId,
      seatIndex,
      userId,
      nickname,
      avatar,
      stack,
      gameType,
      aiCount,
      replaceBot = true,
      autoStart = false,
    } = payload;
    if (!roomId) return reply({ ok: false, reason: 'INVALID_ROOM' });

    const key = String(roomId);
    withRoomLock(key, () => {
      const room = getOrCreateRoom(key, gameType, aiCount);
      socket.join(`room:${key}`);
      trackSocketRoom(socket.id, key);

      const idx = Number(seatIndex);
      if (!Number.isInteger(idx) || idx < 0 || idx >= MAX_SEATS) {
        return reply({ ok: false, reason: 'INVALID_SEAT' });
      }
      const targetSeat = room.seats[idx];
      if (!targetSeat) return reply({ ok: false, reason: 'SEAT_NOT_FOUND' });

      const normalizedUserId = userId != null ? String(userId) : socket.id;
      clearDisconnectTimer(key, normalizedUserId);

      const currentSeated = room.seats.find(
        (s) => s.type === 'human' && (s.socketId === socket.id || s.userId === normalizedUserId),
      );
      cleanupGhostRoomIfNoHumans(room);
      const handActive = isHandActiveInRoom(room);

      if (currentSeated && currentSeated.seatIndex !== idx && handActive) {
        socket.emit('table:error', {
          code: 'HAND_IN_PROGRESS',
          message: '라운드 진행 중에는 좌석을 이동할 수 없습니다.',
        });
        return reply({
          ok: false,
          code: 'HAND_IN_PROGRESS',
          reason: '라운드 진행 중에는 좌석을 이동할 수 없습니다.',
          seatIndex: currentSeated.seatIndex,
        });
      }

      if (!currentSeated && handActive) {
        enqueuePendingHuman(room, {
          socketId: socket.id,
          userId: normalizedUserId,
          nickname,
          avatar,
          stack,
          preferredSeat: idx,
        });
        room.updatedAt = Date.now();
        emitRoomState(io, room);
        return reply({
          ok: true,
          queuedForNextHand: true,
          status: '대기중...',
          preferredSeat: idx,
        });
      }

      const isSameOwner =
        targetSeat.type === 'human' &&
        (targetSeat.socketId === socket.id || targetSeat.userId === normalizedUserId);
      if (targetSeat.type === 'human' && !isSameOwner && !targetSeat.disconnected) {
        return reply({ ok: false, reason: 'SEAT_OCCUPIED' });
      }
      if (targetSeat.type === 'bot' && !replaceBot) {
        return reply({ ok: false, reason: 'BOT_SEAT_LOCKED' });
      }

      for (const s of room.seats) {
        if (
          s.seatIndex !== idx &&
          s.type === 'human' &&
          (s.socketId === socket.id || s.userId === normalizedUserId)
        ) {
          room.seats[s.seatIndex] = createEmptySeat(s.seatIndex);
        }
      }

      removeFromPendingQueue(room, socket.id, normalizedUserId);

      const wasBot = targetSeat.type === 'bot';
      const nextStack = Math.max(0, Number(stack ?? 0));
      room.seats[idx] = createHumanSeat(
        idx,
        { socketId: socket.id, userId: normalizedUserId, nickname, avatar, stack: nextStack },
        false,
      );
      if (wasBot) room.aiCount = room.seats.filter((s) => s.type === 'bot').length;

      room.updatedAt = Date.now();
      emitRoomState(io, room);

      if (autoStart && !isHandActiveInRoom(room)) {
        const playableCount = room.seats.filter(
          (s) => s && !s.isEmpty && !s.disconnected && s.folded !== true && Number(s.stack || 0) > 0,
        ).length;
        if (playableCount >= 2) {
          startRoomHand(io, room);
        }
      }

      reply({ ok: true, seatIndex: idx, queuedForNextHand: false });
    });
  });

  socket.on('table:start', ({ roomId, gameType, aiCount } = {}, ack) => {
    const reply = (res) => {
      if (typeof ack === 'function') ack(res);
    };
    if (!roomId) return reply({ ok: false, reason: 'INVALID_ROOM' });
    const key = String(roomId);
    withRoomLock(key, () => {
      if (!socketRooms.get(socket.id)?.has(key)) return reply({ ok: false, reason: 'NOT_IN_ROOM' });
      const room = getOrCreateRoom(key, gameType, aiCount);
      cleanupGhostRoomIfNoHumans(room);
      reply(startRoomHand(io, room));
    });
  });

  socket.on('table:action', ({ roomId, type, raiseTo, discardCardId, discardCard } = {}, ack) => {
    const reply = (res) => {
      if (typeof ack === 'function') ack(res);
    };
    if (!roomId) return reply({ ok: false, reason: 'INVALID_ROOM' });
    const key = String(roomId);
    withRoomLock(key, () => {
      const room = rooms.get(key);
      if (!room) return reply({ ok: false, reason: 'ROOM_NOT_FOUND' });
      if (!isHandActiveInRoom(room)) return reply({ ok: false, reason: 'NO_ACTIVE_HAND' });

      if (room.gameType === 'SEOTDA' && room.game.street === 'DISCARD_ONE') {
        const seat = room.seats.find(
          (s) => s.isHuman && s.socketId === socket.id && !s.folded && !s.disconnected,
        );
        if (!seat) return reply({ ok: false, reason: 'NOT_SEAT_OWNER' });

        if (type === 'FOLD') {
          seat.folded = true;
          seat.acted = true;
          seat.lastAction = '다이';
          pushRoomLog(room, `${seat.nickname} 다이`);
          const alive = room.seats.filter((item) => !item.isEmpty && !item.folded);
          if (alive.length === 1) {
            finishHandWithWinners(io, room, [alive[0]], `${alive[0].nickname} 승리`, false);
            return reply({ ok: true });
          }
          const stillWaitingHuman = room.seats.find(
            (s) => s.isHuman && !s.folded && !s.disconnected && (s.cards?.length || 0) >= 3,
          );
          if (stillWaitingHuman) {
            room.game.activeTurnIdx = stillWaitingHuman.seatIndex;
            room.updatedAt = Date.now();
            emitRoomState(io, room);
            return reply({ ok: true });
          }
          startSeotdaFinalBetting(io, room);
          return reply({ ok: true });
        }

        if (type !== 'DISCARD_ONE' || seat.cards.length < 3) {
          return reply({ ok: false, reason: 'INVALID_DISCARD' });
        }

        const targetId = String(discardCardId ?? discardCard?.id ?? '');
        let dropIdx = seat.cards.findIndex((c) => String(c?.id ?? '') === targetId);
        if (dropIdx < 0) dropIdx = seat.cards.length - 1;
        const removed = seat.cards[dropIdx];
        seat.discardedCard = removed || null;
        seat.cards = seat.cards.filter((_, i) => i !== dropIdx);
        const ev = evaluateSeotdaPair(seat.cards);
        seat.handLabel = ev.name;
        pushRoomLog(room, `${seat.nickname} 패 1장 버림 · 남은 2장 [${ev.name}]`);

        const stillWaitingHuman = room.seats.find(
          (s) => s.isHuman && !s.folded && !s.disconnected && (s.cards?.length || 0) >= 3,
        );
        if (stillWaitingHuman) {
          room.game.activeTurnIdx = stillWaitingHuman.seatIndex;
          room.updatedAt = Date.now();
          emitRoomState(io, room);
          return reply({ ok: true, waitingOthers: true });
        }

        startSeotdaFinalBetting(io, room);
        return reply({ ok: true });
      }

      const idx = room.game.activeTurnIdx;
      const actor = room.seats[idx];
      if (!actor || !actor.isHuman || actor.socketId !== socket.id) {
        return reply({ ok: false, reason: 'NOT_YOUR_TURN' });
      }
      reply(applyGameAction(io, room, idx, type, raiseTo));
    });
  });

  socket.on('table:requestExit', ({ roomId, cancel = false } = {}, ack) => {
    const reply = result => { if (typeof ack === 'function') ack(result); };
    if (!roomId) return reply({ ok: false, reason: 'INVALID_ROOM' });
    const key = String(roomId);
    withRoomLock(key, () => {
      const room = rooms.get(key);
      if (!room || !socketRooms.get(socket.id)?.has(key)) {
        return reply({ ok: true, queued: false, exited: true });
      }
      const seat = room.seats.find(item => item.type === 'human' && item.socketId === socket.id);
      if (cancel) {
        if (seat) seat.exitAfterHand = false;
        return reply({ ok: true, queued: false });
      }
      if (seat && !seat.queuedForNextHand && isHandActiveInRoom(room)) {
        seat.exitAfterHand = true;
        return reply({ ok: true, queued: true });
      }
      socket.leave(`room:${key}`);
      untrackSocketRoom(socket.id, key);
      reconcileVoiceRoom(key);
      const { changed, emitted } = releaseUserSeatsInRoom(io, room, socket.id);
      if (changed && !emitted) emitRoomState(io, room);
      reply({ ok: true, queued: false, exited: true });
    });
  });

  socket.on('table:leaveSeat', ({ roomId, seatIndex } = {}, ack) => {
    const reply = (res) => {
      if (typeof ack === 'function') ack(res);
    };
    if (!roomId) return reply({ ok: false, reason: 'INVALID_ROOM' });
    const key = String(roomId);
    withRoomLock(key, () => {
      const room = rooms.get(key);
      if (!room) return reply({ ok: false, reason: 'ROOM_NOT_FOUND' });
      if (isHandActiveInRoom(room)) {
        socket.emit('table:error', {
          code: 'HAND_IN_PROGRESS',
          message: '라운드 진행 중에는 좌석을 비울 수 없습니다.',
        });
        return reply({
          ok: false,
          code: 'HAND_IN_PROGRESS',
          reason: '라운드 진행 중에는 좌석을 비울 수 없습니다.',
        });
      }
      const idx = Number(seatIndex);
      const seat = room.seats[idx];
      if (!seat || seat.type !== 'human' || seat.socketId !== socket.id) {
        return reply({ ok: false, reason: 'NOT_SEAT_OWNER' });
      }
      clearDisconnectTimer(key, seat.userId);
      room.seats[idx] = createEmptySeat(idx);
      room.updatedAt = Date.now();
      emitRoomState(io, room);
      reply({ ok: true });
    });
  });

  socket.on('table:setAiCount', ({ roomId, aiCount } = {}, ack) => {
    const reply = (res) => {
      if (typeof ack === 'function') ack(res);
    };
    if (!roomId) return reply({ ok: false, reason: 'INVALID_ROOM' });
    const key = String(roomId);
    withRoomLock(key, () => {
      const room = rooms.get(key);
      if (!room) return reply({ ok: false, reason: 'ROOM_NOT_FOUND' });

      if (isHandActiveInRoom(room)) {
        socket.emit('table:error', {
          code: 'HAND_IN_PROGRESS',
          message: '봇 추가/제거는 라운드 시작 전에만 가능합니다.',
        });
        return reply({
          ok: false,
          code: 'HAND_IN_PROGRESS',
          reason: '봇 추가/제거는 라운드 시작 전에만 가능합니다.',
          aiCount: room.aiCount,
        });
      }

      const parsed = Number(aiCount);
      if (!Number.isFinite(parsed)) {
        return reply({ ok: false, reason: 'INVALID_AI_COUNT', aiCount: room.aiCount });
      }

      const humanCount = room.seats.filter((s) => s.type === 'human').length;
      const desiredBots = Math.max(0, Math.min(MAX_SEATS - humanCount, Math.floor(parsed)));
      let currentBots = room.seats.filter((s) => s.type === 'bot').length;

      for (let i = MAX_SEATS - 1; i >= 0 && currentBots > desiredBots; i--) {
        if (room.seats[i].type === 'bot') {
          room.seats[i] = createEmptySeat(i);
          currentBots -= 1;
        }
      }
      for (let i = 0; i < MAX_SEATS && currentBots < desiredBots; i++) {
        if (room.seats[i].type === 'empty') {
          room.seats[i] = createBotSeat(i, i);
          currentBots += 1;
        }
      }

      room.aiCount = currentBots;
      room.updatedAt = Date.now();
      emitRoomState(io, room);
      reply({ ok: true, aiCount: room.aiCount });
    });
  });

  socket.on('disconnect', () => {
    const joined = Array.from(socketRooms.get(socket.id) || []);
    for (const key of joined) {
      withRoomLock(key, () => {
        const room = rooms.get(key);
        if (!room) return;
        let marked = removeFromPendingQueue(room, socket.id, null);
        for (const seat of room.seats) {
          if (seat.type === 'human' && seat.socketId === socket.id) {
            seat.disconnected = true;
            seat.lastAction = '재접속 대기';
            marked = true;

            const timerKey = `${key}:${seat.userId}`;
            clearDisconnectTimer(key, seat.userId);
            const timer = setTimeout(() => {
              withRoomLock(key, () => {
                const targetRoom = rooms.get(key);
                if (!targetRoom) return;
                const currentSeat = targetRoom.seats[seat.seatIndex];
                if (currentSeat && currentSeat.type === 'human' && currentSeat.disconnected) {
                  const { changed, emitted } = releaseUserSeatsInRoom(
                    io,
                    targetRoom,
                    null,
                    currentSeat.userId,
                  );
                  if (changed && !emitted) emitRoomState(io, targetRoom);
                }
              });
            }, DISCONNECT_GRACE_MS);
            disconnectTimers.set(timerKey, timer);
          }
        }

        const ghostCleaned = cleanupGhostRoomIfNoHumans(room);
        if (marked || ghostCleaned) {
          room.updatedAt = Date.now();
          emitRoomState(io, room);
        }
      });
    }
    socketRooms.delete(socket.id);
  });
};

// 클라이언트가 선택한 방 번호 대신 서버가 관리하는 소켓과 실제 좌석으로 참가를 검증합니다.
module.exports.findVoiceSeat = (socket, userId) => {
  const roomId = socket.data.pokerVoiceRoom;
  const room = rooms.get(roomId);
  if (!socket.connected || !room || roomId !== 'holdem-room-1:' + room.gameType
      || !socketRooms.get(socket.id)?.has(roomId) || !socket.rooms.has('room:' + roomId)) return null;
  const seat = room.seats.find(item => item.type === 'human' && item.socketId === socket.id
    && !item.disconnected && !item.queuedForNextHand && (userId === undefined || item.userId === userId));
  return seat ? { roomId, seatIndex: seat.seatIndex, userId: seat.userId, nickname: seat.nickname } : null;
};
