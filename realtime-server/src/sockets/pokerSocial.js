const MAX_MESSAGES = 40;
const REACTIONS = [
  { emoji: '👍', label: '좋아요' }, { emoji: '👏', label: '박수' }, { emoji: '😂', label: '웃음' },
  { emoji: '😮', label: '놀람' }, { emoji: '😎', label: '여유' }, { emoji: '😭', label: '슬픔' },
];
const allowedReactions = new Set(REACTIONS.map(({ emoji }) => emoji));
const messagesByRoom = new Map();
let nextMessageId = 0;

function registerPokerSocial(io, socket, findSeat) {
  function currentSeat(payload, ack) {
    const seat = findSeat(socket);
    if (seat && seat.roomId === payload?.roomId) return seat;
    ack({ ok: false, reason: 'NOT_SEATED' });
    return null;
  }

  function broadcast(roomId, event, data) {
    // 방에 들어와 있더라도 실제 착석한 사람에게만 채팅과 감정표현을 보냅니다.
    for (const id of io.sockets.adapter.rooms.get('room:' + roomId) ?? []) {
      const recipient = io.sockets.sockets.get(id);
      if (recipient && findSeat(recipient)?.roomId === roomId) recipient.emit(event, data);
    }
  }

  function allow(key, interval, ack) {
    const time = Date.now();
    if (time < (socket.data[key] ?? 0)) {
      ack({ ok: false, reason: 'TOO_FAST' });
      return false;
    }
    socket.data[key] = time + interval;
    return true;
  }

  socket.on('poker:social:sync', (payload, ack) => {
    if (typeof ack !== 'function') return;
    const seat = currentSeat(payload, ack);
    if (!seat || !allow('pokerSocialSync', 300, ack)) return;
    ack({ ok: true, messages: messagesByRoom.get(seat.roomId) ?? [], reactions: REACTIONS });
  });

  socket.on('poker:social:chat', (payload, ack) => {
    if (typeof ack !== 'function') return;
    const seat = currentSeat(payload, ack);
    if (!seat) return;
    const text = typeof payload.message === 'string' ? payload.message.trim() : '';
    if (!text || text.length > 160) return ack({ ok: false, reason: 'INVALID_MESSAGE' });
    if (!allow('pokerSocialChat', 700, ack)) return;

    // 클라이언트가 별명이나 좌석을 정할 수 없도록 서버의 착석 정보를 사용합니다.
    const message = {
      id: ++nextMessageId, roomId: seat.roomId, userId: seat.userId,
      name: String(seat.nickname || '플레이어').slice(0, 32), text,
    };
    const messages = messagesByRoom.get(seat.roomId) ?? [];
    messages.push(message);
    if (messages.length > MAX_MESSAGES) messages.shift();
    messagesByRoom.set(seat.roomId, messages);
    broadcast(seat.roomId, 'poker:social:message', message);
    ack({ ok: true });
  });

  socket.on('poker:social:react', (payload, ack) => {
    if (typeof ack !== 'function') return;
    const seat = currentSeat(payload, ack);
    if (!seat) return;
    if (!allowedReactions.has(payload.emoji)) return ack({ ok: false, reason: 'INVALID_REACTION' });
    if (!allow('pokerSocialReaction', 1200, ack)) return;

    broadcast(seat.roomId, 'poker:social:reaction', {
      roomId: seat.roomId, userId: seat.userId, emoji: payload.emoji,
    });
    ack({ ok: true });
  });
}

module.exports = registerPokerSocial;
