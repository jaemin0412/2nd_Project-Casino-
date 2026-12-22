// C:\Users\keduit\Desktop\2nd_Project(Casino)\2nd_Project(Casino)\realtime-server\src\sockets\roomSocket.js
const MAX_SEATS = 6;

const BOT_PROFILES = [
  { id: 'bot-1', name: '김충만', avatar: '♠', stack: 5000000 },
  { id: 'bot-2', name: '이중해', avatar: '♣', stack: 5000000 },
  { id: 'bot-3', name: '이영광', avatar: '♦', stack: 5000000 },
  { id: 'bot-4', name: '최동완', avatar: '♥', stack: 5000000 },
  { id: 'bot-5', name: '박정훈', avatar: '★', stack: 5000000 },
];

// roomId -> { roomId, gameType, aiCount, handNo, seats: [...], updatedAt }
const rooms = new Map();
// socketId -> Set(roomId)
const socketRooms = new Map();
// roomId -> Promise lock (동시 착석 경쟁 방지)
const roomLocks = new Map();

function createEmptySeat(seatIndex) {
  return {
    seatIndex,
    type: 'empty', // 'empty' | 'bot' | 'human'
    socketId: null,
    userId: null,
    nickname: '빈 좌석',
    avatar: '+',
    stack: 0,
    isBot: false,
    isHuman: false,
    isEmpty: true,
    folded: false,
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
    folded: false,
    lastAction: '대기 중',
  };
}

function getOrCreateRoom(roomId, gameType = 'HOLDEM', defaultAiCount = 4) {
  const key = String(roomId || 'default-room');
  let room = rooms.get(key);
  if (room) {
    if (gameType && !room.gameType) room.gameType = gameType;
    return room;
  }

  const aiCount = Math.max(0, Math.min(MAX_SEATS - 1, Number(defaultAiCount ?? 4)));
  const seats = Array.from({ length: MAX_SEATS }, (_, idx) =>
    idx < aiCount ? createBotSeat(idx, idx) : createEmptySeat(idx)
  );

  room = {
    roomId: key,
    gameType: gameType || 'HOLDEM',
    aiCount,
    handNo: 0,
    seats,
    updatedAt: Date.now(),
  };
  rooms.set(key, room);
  return room;
}

function serializeTableState(room) {
  return {
    roomId: room.roomId,
    gameType: room.gameType,
    aiCount: room.aiCount,
    handNo: room.handNo,
    seats: room.seats.map((s) => ({ ...s })),
    updatedAt: room.updatedAt,
  };
}

function withRoomLock(roomId, fn) {
  const key = String(roomId);
  const prev = roomLocks.get(key) || Promise.resolve();
  const run = async () => {
    try {
      return await fn();
    } finally {
      // 예외가 발생해도 다음 대기 요청이 이어지도록 유지
    }
  };
  const next = prev.then(run, run);
  roomLocks.set(
    key,
    next.catch(() => {})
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

function releaseUserSeatsInRoom(room, socketId, userId = null) {
  let changed = false;
  for (const seat of room.seats) {
    const matchSocket = socketId && seat.socketId === socketId;
    const matchUser = userId && seat.userId === String(userId);
    if (seat.type === 'human' && (matchSocket || matchUser)) {
      const restoreBot = room.aiCount > room.seats.filter((s) => s.type === 'bot').length;
      const replacement = restoreBot
        ? createBotSeat(seat.seatIndex, seat.seatIndex)
        : createEmptySeat(seat.seatIndex);
      room.seats[seat.seatIndex] = replacement;
      changed = true;
    }
  }
  if (changed) room.updatedAt = Date.now();
  return changed;
}

function emitRoomState(io, room) {
  io.to(`room:${room.roomId}`).emit('table:state', serializeTableState(room));
}

module.exports = (io, socket) => {
  // 1. 기존 방 입장 + 현재 테이블 스냅샷 동기화
  socket.on('room:join', ({ roomId, user, gameType, aiCount } = {}) => {
    if (!roomId) return;
    const key = String(roomId);
    const room = getOrCreateRoom(key, gameType, aiCount);

    socket.join(`room:${key}`);
    trackSocketRoom(socket.id, key);

    // 같은 userId가 이전 소켓으로 앉아 있던 자리 정리(새로고침/재접속 대비)
    if (user?.userId != null) {
      releaseUserSeatsInRoom(room, null, user.userId);
    }

    io.to(`room:${key}`).emit('room:userJoined', { socketId: socket.id, user });
    socket.emit('table:state', serializeTableState(room));
  });

  // 2. 방 퇴장 + 좌석 해제
  socket.on('room:leave', ({ roomId, userId } = {}) => {
    if (!roomId) return;
    const key = String(roomId);
    const room = rooms.get(key);

    socket.leave(`room:${key}`);
    untrackSocketRoom(socket.id, key);

    if (room) {
      const changed = releaseUserSeatsInRoom(room, socket.id, userId);
      if (changed) emitRoomState(io, room);
    }
    io.to(`room:${key}`).emit('room:userLeft', { socketId: socket.id, userId });
  });

  // 3. 테이블 채팅
  socket.on('room:chat', ({ roomId, nickname, message } = {}) => {
    if (!roomId || !message) return;
    io.to(`room:${roomId}`).emit('room:chatMessage', {
      nickname,
      message,
      timestamp: Date.now(),
    });
  });

  // 4. 스냅샷 수동 요청
  socket.on('table:sync', ({ roomId, gameType } = {}) => {
    if (!roomId) return;
    const room = getOrCreateRoom(String(roomId), gameType);
    socket.emit('table:state', serializeTableState(room));
  });

  // 5. 좌석 선점 (빈 좌석 또는 AI/bot 좌석 교체)
  socket.on('table:sit', (payload = {}, ack) => {
    const { roomId, seatIndex, userId, nickname, avatar, stack, gameType, replaceBot = true } = payload;
    const reply = (res) => {
      if (typeof ack === 'function') ack(res);
    };

    if (!roomId) {
      return reply({ ok: false, reason: 'INVALID_ROOM' });
    }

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
      if (!targetSeat) {
        return reply({ ok: false, reason: 'SEAT_NOT_FOUND' });
      }

      // 이미 다른 사람이 앉은 좌석인지 확인
      if (targetSeat.type === 'human' && targetSeat.socketId !== socket.id) {
        return reply({
          ok: false,
          reason: 'SEAT_OCCUPIED',
          state: serializeTableState(room),
        });
      }

      // AI 좌석 교체 시 replaceBot 허용 여부 확인
      if (targetSeat.type === 'bot' && !replaceBot) {
        return reply({
          ok: false,
          reason: 'BOT_SEAT_LOCKED',
          state: serializeTableState(room),
        });
      }

      // 기존에 다른 좌석에 앉아 있던 내 자리 비우기
      for (const s of room.seats) {
        if (s.seatIndex !== idx && s.type === 'human' && s.socketId === socket.id) {
          room.seats[s.seatIndex] = createEmptySeat(s.seatIndex);
        }
      }

      const wasBot = targetSeat.type === 'bot';
      room.seats[idx] = {
        seatIndex: idx,
        type: 'human',
        socketId: socket.id,
        userId: userId != null ? String(userId) : socket.id,
        nickname: nickname || 'PLAYER',
        avatar: avatar || '★',
        stack: Math.max(0, Number(stack ?? 0)),
        isBot: false,
        isHuman: true,
        isEmpty: false,
        folded: false,
        lastAction: '착석 완료',
      };

      if (wasBot) {
        room.aiCount = room.seats.filter((s) => s.type === 'bot').length;
      }

      room.updatedAt = Date.now();
      emitRoomState(io, room);
      reply({ ok: true, seatIndex: idx, state: serializeTableState(room) });
    });
  });

  // 6. 좌석 비우기
  socket.on('table:leaveSeat', ({ roomId, seatIndex } = {}, ack) => {
    const reply = (res) => {
      if (typeof ack === 'function') ack(res);
    };
    if (!roomId) return reply({ ok: false, reason: 'INVALID_ROOM' });

    const key = String(roomId);
    withRoomLock(key, () => {
      const room = rooms.get(key);
      if (!room) return reply({ ok: false, reason: 'ROOM_NOT_FOUND' });

      const idx = Number(seatIndex);
      const seat = room.seats[idx];
      if (!seat || seat.type !== 'human' || seat.socketId !== socket.id) {
        return reply({ ok: false, reason: 'NOT_SEAT_OWNER' });
      }

      room.seats[idx] = createEmptySeat(idx);
      room.updatedAt = Date.now();
      emitRoomState(io, room);
      reply({ ok: true, state: serializeTableState(room) });
    });
  });

  // 7. AI 인원 수 조절 (빈 좌석에 bot 채우거나 bot을 empty로 줄이기)
  socket.on('table:setAiCount', ({ roomId, aiCount } = {}, ack) => {
    const reply = (res) => {
      if (typeof ack === 'function') ack(res);
    };
    if (!roomId) return reply({ ok: false, reason: 'INVALID_ROOM' });

    const key = String(roomId);
    withRoomLock(key, () => {
      const room = rooms.get(key);
      if (!room) return reply({ ok: false, reason: 'ROOM_NOT_FOUND' });

      const humanCount = room.seats.filter((s) => s.type === 'human').length;
      const maxAllowedBots = Math.max(0, MAX_SEATS - humanCount);
      const desiredBots = Math.max(0, Math.min(maxAllowedBots, Number(aiCount ?? 0)));

      let currentBots = room.seats.filter((s) => s.type === 'bot').length;

      // AI 줄이기: 뒤쪽 좌석부터 bot -> empty
      for (let i = MAX_SEATS - 1; i >= 0 && currentBots > desiredBots; i--) {
        if (room.seats[i].type === 'bot') {
          room.seats[i] = createEmptySeat(i);
          currentBots -= 1;
        }
      }

      // AI 늘리기: 앞쪽 빈 좌석부터 empty -> bot
      for (let i = 0; i < MAX_SEATS && currentBots < desiredBots; i++) {
        if (room.seats[i].type === 'empty') {
          room.seats[i] = createBotSeat(i, i);
          currentBots += 1;
        }
      }

      room.aiCount = currentBots;
      room.updatedAt = Date.now();
      emitRoomState(io, room);
      reply({ ok: true, aiCount: room.aiCount, state: serializeTableState(room) });
    });
  });

  // 8. 연결 종료 시 점유 좌석 자동 해제
  socket.on('disconnect', () => {
    const joined = Array.from(socketRooms.get(socket.id) || []);
    for (const key of joined) {
      const room = rooms.get(key);
      if (!room) continue;
      const changed = releaseUserSeatsInRoom(room, socket.id, null);
      if (changed) emitRoomState(io, room);
    }
    socketRooms.delete(socket.id);
  });
};