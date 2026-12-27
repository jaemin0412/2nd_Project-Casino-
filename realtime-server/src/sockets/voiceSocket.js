const { sessionUser } = require('../api/voiceSession');

const rooms = new Map();
const SESSION_CHECK_MS = 30000;

function publish(room) {
  const roster = [...room.values()].map(({ socket, seat, mic, speaking }) => ({
    socketId: socket.id, seatIndex: seat.seatIndex, userId: seat.userId, mic, speaking,
  }));
  for (const { socket } of room.values()) socket.emit('voice:roster', roster);
}

function remove(member, notify = true) {
  const { socket, seat, timer } = member;
  const room = rooms.get(seat.roomId);
  if (room?.get(socket.id) !== member) return;
  clearInterval(timer);
  room.delete(socket.id);
  delete socket.data.pokerVoice;
  if (notify) socket.emit('voice:closed');
  if (room.size) publish(room);
  else rooms.delete(seat.roomId);
}

function checkSeat(member) {
  const seat = member.findSeat(member.socket, member.seat.userId);
  if (seat?.roomId === member.seat.roomId) return seat;
  remove(member);
}

// 게임이 좌석을 갱신하면 기존 WebRTC 연결도 즉시 제거하거나 새 좌석 번호를 반영합니다.
function reconcileVoiceRoom(roomId) {
  const room = rooms.get(roomId);
  if (!room) return;
  let moved = false;
  for (const member of room.values()) {
    const seat = checkSeat(member);
    if (seat && seat.seatIndex !== member.seat.seatIndex) {
      member.seat = seat;
      moved = true;
    }
  }
  if (moved && room.size) publish(room);
}

function registerVoiceSocket(socket, findSeat) {
  socket.on('voice:join', (payload, ack) => {
    if (typeof ack !== 'function') return;
    const admission = socket.data.voiceTicket;
    if (!admission || admission.ticket !== payload?.ticket) return ack({ ok: false });
    delete socket.data.voiceTicket;
    const seat = findSeat(socket, admission.userId);
    if (!seat || seat.roomId !== admission.roomId || admission.expires <= Date.now()) return ack({ ok: false });
    if (socket.data.pokerVoice) remove(socket.data.pokerVoice, false);

    const room = rooms.get(seat.roomId) || new Map();
    const member = { socket, seat, findSeat, mic: false, speaking: false, rate: 0, windowStart: 0 };
    room.set(socket.id, member);
    rooms.set(seat.roomId, room);
    socket.data.pokerVoice = member;
    member.timer = setInterval(async () => {
      if (!checkSeat(member)) return;
      // 로그아웃하거나 세션이 만료돼도 기존 P2P 연결을 남기지 않습니다.
      const userId = await sessionUser(admission.cookie).catch(() => null);
      if (userId !== member.seat.userId) remove(member);
    }, SESSION_CHECK_MS);
    member.timer.unref();
    ack({ ok: true });
    publish(room);
  });

  socket.on('voice:state', payload => {
    const member = socket.data.pokerVoice;
    if (!member || !checkSeat(member) || !withinRate(member)) return;
    const mic = payload?.mic === true;
    const speaking = mic && payload?.speaking === true;
    if (mic === member.mic && speaking === member.speaking) return;
    Object.assign(member, { mic, speaking });
    publish(rooms.get(member.seat.roomId));
  });

  socket.on('voice:signal', payload => {
    const member = socket.data.pokerVoice;
    if (!member || !checkSeat(member) || !withinRate(member)) return;
    const room = rooms.get(member.seat.roomId);
    const target = room?.get(payload?.to);
    if (!target || target === member || !checkSeat(target)) return;
    const { description, candidate } = payload;
    if (['offer', 'answer'].includes(description?.type)
        && typeof description.sdp === 'string' && description.sdp.length <= 16000
        && description.sdp.split(/\r?\n/).filter(line => line.startsWith('m=')).every(line => line.startsWith('m=audio '))) {
      target.socket.emit('voice:signal', { from: socket.id, description: { type: description.type, sdp: description.sdp } });
    } else if (typeof candidate?.candidate === 'string' && candidate.candidate.length <= 2048) {
      target.socket.emit('voice:signal', {
        from: socket.id,
        candidate: {
          candidate: candidate.candidate,
          sdpMid: typeof candidate.sdpMid === 'string' ? candidate.sdpMid.slice(0, 64) : null,
          sdpMLineIndex: Number.isInteger(candidate.sdpMLineIndex) ? candidate.sdpMLineIndex : null,
        },
      });
    }
  });

  function leave() {
    delete socket.data.voiceTicket;
    if (socket.data.pokerVoice) remove(socket.data.pokerVoice, false);
  }
  socket.on('voice:leave', leave);
  socket.on('disconnect', leave);
}

function withinRate(member) {
  const now = Date.now();
  if (now - member.windowStart >= 1000) {
    member.windowStart = now;
    member.rate = 0;
  }
  return ++member.rate <= 60;
}

module.exports = { registerVoiceSocket, reconcileVoiceRoom };
