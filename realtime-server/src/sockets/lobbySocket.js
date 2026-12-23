// C:\Users\keduit\Desktop\2nd_Project(Casino)\2nd_Project(Casino)\realtime-server\src\sockets\lobbySocket.js
const { readAvatarSnapshot } = require('./readAvatarSnapshot');
const activePlayers = new Map();

function toFiniteNumber(value, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function extractTransform(payload = {}, fallback = {}) {
  const pos = payload.position || payload;
  const prevPos = fallback.position || {};
  return {
    position: {
      x: toFiniteNumber(pos.x, prevPos.x ?? 0),
      y: toFiniteNumber(pos.y, prevPos.y ?? 0),
      z: toFiniteNumber(pos.z, prevPos.z ?? 0),
    },
    rotationY: toFiniteNumber(payload.rotationY ?? payload.rotY, fallback.rotationY ?? 0),
  };
}

function registerLobbySocket(io, socket) {
  // 1. 로비 입장: 기존 접속자 목록 반환 + 타 유저에게 입장 알림
  socket.on('lobby:join', (payload = {}) => {
    const prev = activePlayers.get(socket.id) || {};
    const { position, rotationY } = extractTransform(payload, prev);

    const player = {
      socketId: socket.id,
      userId: payload.userId ?? prev.userId ?? socket.id,
      nickname: payload.nickname || prev.nickname || 'Guest',
      roomId: payload.roomId || prev.roomId || 'lobby',
      position,
      rotationY,
      avatarState: readAvatarSnapshot(payload, prev.avatarState),
    };

    activePlayers.set(socket.id, player);

    // 본인을 제외한 현재 접속자 목록 전송
    const otherPlayers = Array.from(activePlayers.values()).filter(
      (p) => p.socketId !== socket.id
    );
    socket.emit('lobby:players', otherPlayers);

    // 다른 클라이언트들에게 신규/갱신 접속자 브로드캐스트
    socket.broadcast.emit('lobby:playerJoined', player);
    console.log(`[LOBBY] JOIN: ${player.nickname} (${socket.id}) | 방: ${player.roomId} | 총 ${activePlayers.size}명`);
  });

  // 2. 위치 / 회전 / 방 이동 / 닉네임 동기화
  socket.on('lobby:move', (payload = {}) => {
    let current = activePlayers.get(socket.id);
    if (!current) {
      const { position, rotationY } = extractTransform(payload);
      current = {
        socketId: socket.id,
        userId: payload.userId ?? socket.id,
        nickname: payload.nickname || 'Guest',
        roomId: payload.roomId || 'lobby',
        position,
        rotationY,
        avatarState: readAvatarSnapshot(payload),
      };
      activePlayers.set(socket.id, current);
    } else {
      const { position, rotationY } = extractTransform(payload, current);
      current.userId = payload.userId ?? current.userId;
      if (payload.nickname) current.nickname = payload.nickname;
      if (payload.roomId) current.roomId = payload.roomId;
      current.position = position;
      current.rotationY = rotationY;
      current.avatarState = readAvatarSnapshot(payload, current.avatarState);
    }

    socket.broadcast.emit('lobby:playerMoved', {
      socketId: socket.id,
      userId: current.userId,
      nickname: current.nickname,
      roomId: current.roomId,
      position: current.position,
      rotationY: current.rotationY,
      avatarState: current.avatarState,
    });
  });

  // 2-1. 펀치·발차기·이모트 액션 브로드캐스트
  socket.on('lobby:action', (payload = {}) => {
    if (!payload.action) return;
    const current = activePlayers.get(socket.id);
    const timeScale = Number(payload.timeScale);
    if (current) current.avatarState = readAvatarSnapshot(payload, current.avatarState);

    socket.broadcast.emit('lobby:playerAction', {
      socketId: socket.id,
      roomId: payload.roomId || current?.roomId || 'lobby',
      action: payload.action,
      avatarState: current?.avatarState,
      timeScale: Number.isFinite(timeScale) ? timeScale : 1.0,
    });
  });

  // 3. 퇴장 처리
  socket.on('disconnect', () => {
    const leftPlayer = activePlayers.get(socket.id);
    if (!leftPlayer) return;

    activePlayers.delete(socket.id);
    socket.broadcast.emit('lobby:playerLeft', { socketId: socket.id });
    console.log(`[LOBBY] LEFT: ${leftPlayer.nickname} (${socket.id}) | 남은 인원 ${activePlayers.size}명`);
  });
}

module.exports = registerLobbySocket;