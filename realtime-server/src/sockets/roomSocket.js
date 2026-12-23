// C:\Users\keduit\Desktop\2nd_Project(Casino)\2nd_Project(Casino)\realtime-server\src\sockets\roomSocket.js
const MAX_SEATS = 5;
const SB = 500;
const BB = 1000;
const ANTE = 500;
const PING_AMOUNT = 1000;
const MAX_RAISES_PER_STREET = 3;
const DISCONNECT_GRACE_MS = 12000;

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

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

function normalizeGameType(gameType) {
  const upper = String(gameType || 'HOLDEM').toUpperCase();
  if (upper === 'SEOTDA' || upper === '섯다') return 'SEOTDA';
  if (upper === 'SEVEN_CARD' || upper === 'SEVENCARD' || upper === '세븐포커') return 'SEVEN_CARD';
  return 'HOLDEM';
}

function isHandActiveInRoom(room) {
  if (!room || typeof room !== 'object') return false;
  const game = room.game;
  if (!game) return false;

  const street = String(game.street || game.phase || 'IDLE').toUpperCase();
  if (!['IDLE', 'WAITING', 'SHOWDOWN', 'FINISHED', 'ENDED'].includes(street)) {
    return true;
  }

  const seats = Array.isArray(room.seats) ? room.seats : [];
  return seats.some(
    (s) =>
      s &&
      !s.isEmpty &&
      !s.disconnected &&
      s.type === 'human' &&
      s.folded === false &&
      (s.cards?.length || 0) > 0,
  );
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
  const kinds = ['kwang', 'tti', 'yul', 'pi'];
  const deck = [];
  for (let month = 1; month <= 10; month++) {
    for (let i = 0; i < 2; i++) {
      const kind = i === 0 && [1, 3, 8].includes(month) ? 'kwang' : kinds[(month + i) % kinds.length];
      const id = `h-${month}-${i + 1}`;
      deck.push({
        id,
        month,
        rank: month,
        kind,
        label: `${month}월`,
        short: `${month}월`,
        image: `/images/hwatu/${month}-${kind}.jpg`,
      });
    }
  }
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
  const isKwangPair = a.kind === 'kwang' && b.kind === 'kwang';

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
    return { score: 8000 + m1 * 100, name: `${m1}땡` };
  }
  const pairSet = new Set([m1, m2]);
  if (pairSet.has(1) && pairSet.has(2)) return { score: 7500, name: '알리' };
  if (pairSet.has(1) && pairSet.has(4)) return { score: 7400, name: '독사' };
  if (pairSet.has(1) && pairSet.has(9)) return { score: 7300, name: '구삥' };
  if (pairSet.has(1) && pairSet.has(10)) return { score: 7200, name: '장삥' };
  if (pairSet.has(4) && pairSet.has(10)) return { score: 7100, name: '장사' };
  if (pairSet.has(4) && pairSet.has(6)) return { score: 7000, name: '세륙' };

  const kkeut = (m1 + m2) % 10;
  return { score: 1000 + kkeut * 100, name: kkeut === 0 ? '망통' : `${kkeut}끗` };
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
    if (!best || ev.score > best.ev.score) best = { ev, pair: item.pair, discardIdx: item.discardIdx };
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

function getOrCreateRoom(roomId, gameType = 'HOLDEM', defaultAiCount = 4) {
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

  const aiCount = Math.max(0, Math.min(MAX_SEATS - 1, Number(defaultAiCount ?? 4)));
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
      settlements: room.game.settlements,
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
  roomLocks.set(key, next.catch(() => {}));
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

function releaseUserSeatsInRoom(room, socketId, userId = null) {
  let changed = removeFromPendingQueue(room, socketId, userId);
  for (const seat of room.seats) {
    const matchSocket = socketId && seat.socketId === socketId;
    const matchUser = userId && seat.userId === String(userId);
    if (seat.type === 'human' && (matchSocket || matchUser)) {
      clearDisconnectTimer(room.roomId, seat.userId);
      const restoreBot = room.aiCount > room.seats.filter((s) => s.type === 'bot').length;
      room.seats[seat.seatIndex] = restoreBot
        ? createBotSeat(seat.seatIndex, seat.seatIndex)
        : createEmptySeat(seat.seatIndex);
      changed = true;
    }
  }
  if (changed) room.updatedAt = Date.now();
  return changed;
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
    .map((s) => ({
      socketId: s.socketId,
      userId: s.userId,
      delta: Number(s.stack || 0) - Number(s.handStartStack || 0),
      handNo: room.handNo,
    }));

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

  if (room.pendingQueue?.length > 0) {
    setTimeout(() => {
      withRoomLock(room.roomId, () => {
        const targetRoom = rooms.get(room.roomId);
        if (!targetRoom) return;
        if (!['SHOWDOWN', 'FINISHED', 'IDLE'].includes(targetRoom.game.street)) return;
        reconcilePendingQueueBeforeHand(targetRoom);
        targetRoom.updatedAt = Date.now();
        emitRoomState(io, targetRoom);
      });
    }, 1500);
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
  if (idx < 0 || ['IDLE', 'SHOWDOWN', 'FINISHED'].includes(room.game.street)) return;
  const actor = room.seats[idx];
  if (!actor || !actor.isBot || actor.isEmpty || actor.folded) return;

  const timer = setTimeout(() => {
    withRoomLock(room.roomId, () => {
      const currentRoom = rooms.get(room.roomId);
      if (!currentRoom || currentRoom.game.activeTurnIdx !== idx) return;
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

  const humanWaiter = room.seats.find((s) => s.isHuman && !s.folded && !s.disconnected);
  if (humanWaiter) {
    room.game.street = 'DISCARD_ONE';
    room.game.phase = 'DISCARD_ONE';
    room.game.activeTurnIdx = humanWaiter.seatIndex;
    pushRoomLog(room, '3번째 패 배분 완료 · 3장 중 버릴 1장을 선택하세요');
    room.updatedAt = Date.now();
    emitRoomState(io, room);
    return;
  }

  room.game.street = 'BETTING_FINAL';
  room.game.phase = 'BETTING_FINAL';
  room.game.currentBet = 0;
  room.game.raiseCount = 0;
  for (const s of room.seats) {
    s.roundBet = 0;
    s.acted = s.isEmpty || s.folded || s.stack <= 0;
  }
  const nextIdx = findNextActor(room, room.game.dealerIdx);
  room.game.firstActorIdx = nextIdx;
  room.game.activeTurnIdx = nextIdx;
  room.updatedAt = Date.now();
  emitRoomState(io, room);
  if (nextIdx === -1) runShowdown(io, room);
  else scheduleBotTurnIfNeeded(io, room);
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
    if (room.game.roundNumber < 4) {
      room.game.roundNumber += 1;
      const streetMap = { 2: '4TH', 3: '5TH', 4: '6TH' };
      room.game.street = streetMap[room.game.roundNumber] || '7TH';
      room.game.phase = room.game.street;
      for (const s of room.seats) {
        if (!s.isEmpty && !s.folded && s.cards.length < 7 && room.game.deck.length > 0) {
          const card = room.game.deck.pop();
          card.open = s.cards.length >= 2 && s.cards.length <= 5;
          s.cards.push(card);
        }
      }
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
  if (!s || s.isEmpty || s.folded) return;
  const totalPot = room.seats.reduce((sum, item) => sum + (item.potContribution || 0), 0);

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
    const need = Math.max(0, room.game.currentBet - (s.roundBet || 0));
    const pay = Math.min(s.stack, need);
    s.stack -= pay;
    s.roundBet += pay;
    s.potContribution += pay;
    s.acted = true;
    s.lastAction = s.isBot ? '대기 중' : s.stack === 0 ? `ALL-IN ${pay.toLocaleString()}` : `콜 ${pay.toLocaleString()}`;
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
        if (oIdx !== idx && !other.isEmpty && !other.folded && !other.disconnected && other.stack > 0) {
          other.acted = false;
        }
      });
    }
    s.acted = true;
    s.lastAction = s.isBot ? '대기 중' : s.stack === 0 ? `ALL-IN ${target.toLocaleString()}` : `${type} ${target.toLocaleString()}`;
    pushRoomLog(room, `${s.nickname} ${type} ${target.toLocaleString()}`);
  }

  const alive = room.seats.filter((item) => !item.isEmpty && !item.folded);
  if (alive.length === 1) {
    pushRoomLog(room, `${alive[0].nickname} 승리`);
    finishHandWithWinners(io, room, [alive[0]], `${alive[0].nickname} 승리`, false);
    return;
  }

  const nextIdx = findNextActor(room, idx);
  if (nextIdx !== -1) {
    room.game.activeTurnIdx = nextIdx;
    room.updatedAt = Date.now();
    emitRoomState(io, room);
    scheduleBotTurnIfNeeded(io, room);
  } else {
    advanceStreet(io, room);
  }
}

function resetRoomForGameTypeSwitch(room, nextType) {
  clearBotTimer(room.roomId);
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
  clearBotTimer(room.roomId);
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
    for (const s of room.seats) {
      if (!s.isEmpty && !s.folded) {
        const hand = [];
        for (let i = 0; i < 7; i++) {
          const card = deck.pop();
          if (card) {
            card.open = i >= 2 && i <= 5;
            hand.push(card);
          }
        }
        s.cards = hand;
      }
    }
  }

  const firstActor =
    room.gameType === 'HOLDEM' ? findNextActor(room, activeOrder[1]) : findNextActor(room, dealer);
  const startStreet = room.gameType === 'HOLDEM' ? 'PREFLOP' : room.gameType === 'SEOTDA' ? 'BETTING_1' : '4TH';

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
    logs: [`--- 핸드 #${room.handNo} (${room.gameType} · ${startStreet}) ---`, ...(room.game.logs || [])].slice(0, 40),
    winnerShowcase: null,
    resultBanner: null,
    settlements: [],
  };

  room.updatedAt = Date.now();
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

      const userId = user?.userId ?? user?.id;
      if (userId != null) {
        clearDisconnectTimer(key, String(userId));
        const existingSeat = room.seats.find((s) => s.type === 'human' && s.userId === String(userId));
        if (existingSeat) {
          existingSeat.socketId = socket.id;
          existingSeat.disconnected = false;
          if (user?.nickname) existingSeat.nickname = user.nickname;
        }
        const queued = room.pendingQueue.find((q) => q.userId === String(userId));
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
    withRoomLock(key, () => {
      const room = rooms.get(key);
      if (room && releaseUserSeatsInRoom(room, socket.id, userId)) emitRoomState(io, room);
      io.to(`room:${key}`).emit('room:userLeft', { socketId: socket.id, userId });
    });
  });

  socket.on('room:chat', ({ roomId, nickname, message } = {}) => {
    if (!roomId || !message) return;
    io.to(`room:${roomId}`).emit('room:chatMessage', { nickname, message, timestamp: Date.now() });
  });

  socket.on('table:sync', ({ roomId, gameType } = {}) => {
    if (!roomId) return;
    const room = getOrCreateRoom(String(roomId), gameType);
    socket.emit('table:state', serializeTableStateForSocket(room, socket.id));
  });

  socket.on('table:setGameType', ({ roomId, gameType } = {}, ack) => {
    const reply = (res) => { if (typeof ack === 'function') ack(res); };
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

      clearBotTimer(key);
      room.gameType = nextType;
      room.game = createInitialGameState();
      room.updatedAt = Date.now();
      emitRoomState(io, room);
      reply({ ok: true, gameType: room.gameType });
    });
  });

  socket.on('table:sit', (payload = {}, ack) => {
    const reply = (res) => { if (typeof ack === 'function') ack(res); };
    const { roomId, seatIndex, userId, nickname, avatar, stack, gameType, replaceBot = true } = payload;
    if (!roomId) return reply({ ok: false, reason: 'INVALID_ROOM' });

    const key = String(roomId);
    withRoomLock(key, () => {
      const room = getOrCreateRoom(key, gameType);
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
      const handActive = isHandActiveInRoom(room);

      // 이미 착석한 플레이어의 좌석 이동은 라운드 중 차단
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

      // 신규 플레이어가 라운드 중에 입장하면 대기열(대기중...)로 편입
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

      const playableCount = room.seats.filter(
        (s) => s && !s.isEmpty && !s.disconnected && s.folded !== true && Number(s.stack || 0) > 0,
      ).length;
      if (playableCount >= 2 && ['IDLE', 'FINISHED', 'SHOWDOWN'].includes(room.game.street)) {
        startRoomHand(io, room);
      }
      reply({ ok: true, seatIndex: idx, queuedForNextHand: false });
    });
  });

  socket.on('table:start', ({ roomId } = {}, ack) => {
    const reply = (res) => { if (typeof ack === 'function') ack(res); };
    if (!roomId) return reply({ ok: false, reason: 'INVALID_ROOM' });
    const key = String(roomId);
    withRoomLock(key, () => {
      const room = rooms.get(key);
      if (!room) return reply({ ok: false, reason: 'ROOM_NOT_FOUND' });
      reply(startRoomHand(io, room));
    });
  });

  socket.on('table:action', ({ roomId, type, raiseTo, discardCardId, discardCard } = {}, ack) => {
    const reply = (res) => { if (typeof ack === 'function') ack(res); };
    if (!roomId) return reply({ ok: false, reason: 'INVALID_ROOM' });
    const key = String(roomId);
    withRoomLock(key, () => {
      const room = rooms.get(key);
      if (!room) return reply({ ok: false, reason: 'ROOM_NOT_FOUND' });

      if (room.gameType === 'SEOTDA' && room.game.street === 'DISCARD_ONE' && type === 'DISCARD_ONE') {
        const seat = room.seats.find(
          (s) => s.isHuman && s.socketId === socket.id && !s.folded && !s.disconnected,
        );
        if (!seat || seat.cards.length < 3) return reply({ ok: false, reason: 'INVALID_DISCARD' });
        const targetId = String(discardCardId ?? discardCard?.id ?? '');
        let dropIdx = seat.cards.findIndex((c) => String(c?.id ?? '') === targetId);
        if (dropIdx < 0) dropIdx = seat.cards.length - 1;
        const removed = seat.cards[dropIdx];
        seat.discardedCard = removed || null;
        seat.cards = seat.cards.filter((_, i) => i !== dropIdx);
        const ev = evaluateSeotdaPair(seat.cards);
        seat.handLabel = ev.name;
        pushRoomLog(room, `${seat.nickname} 패 1장 버림 · 남은 2장 [${ev.name}]`);

        room.game.street = 'BETTING_FINAL';
        room.game.phase = 'BETTING_FINAL';
        room.game.currentBet = 0;
        room.game.raiseCount = 0;
        for (const s of room.seats) {
          s.roundBet = 0;
          s.acted = s.isEmpty || s.folded || s.stack <= 0;
        }
        const nextIdx = findNextActor(room, room.game.dealerIdx);
        room.game.firstActorIdx = nextIdx;
        room.game.activeTurnIdx = nextIdx;
        room.updatedAt = Date.now();
        emitRoomState(io, room);
        if (nextIdx === -1) runShowdown(io, room);
        else scheduleBotTurnIfNeeded(io, room);
        return reply({ ok: true });
      }

      const idx = room.game.activeTurnIdx;
      const actor = room.seats[idx];
      if (!actor || !actor.isHuman || actor.socketId !== socket.id) {
        return reply({ ok: false, reason: 'NOT_YOUR_TURN' });
      }
      applyGameAction(io, room, idx, type, raiseTo);
      reply({ ok: true });
    });
  });

  socket.on('table:leaveSeat', ({ roomId, seatIndex } = {}, ack) => {
    const reply = (res) => { if (typeof ack === 'function') ack(res); };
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
        return reply({ ok: false, code: 'HAND_IN_PROGRESS', reason: '라운드 진행 중에는 좌석을 비울 수 없습니다.' });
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
    const reply = (res) => { if (typeof ack === 'function') ack(res); };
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

      const humanCount = room.seats.filter((s) => s.type === 'human').length;
      const desiredBots = Math.max(0, Math.min(MAX_SEATS - humanCount, Number(aiCount ?? 0)));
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
                  if (releaseUserSeatsInRoom(targetRoom, null, currentSeat.userId)) {
                    emitRoomState(io, targetRoom);
                  }
                }
              });
            }, DISCONNECT_GRACE_MS);
            disconnectTimers.set(timerKey, timer);
          }
        }
        if (marked) {
          room.updatedAt = Date.now();
          emitRoomState(io, room);
        }
        if (!room.seats.some((s) => s.type === 'human' && !s.disconnected)) clearBotTimer(key);
      });
    }
    socketRooms.delete(socket.id);
  });
};