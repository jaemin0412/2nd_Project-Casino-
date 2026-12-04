// 로비 아바타 위치 동기화 및 VIP/큰손 입장 알림
module.exports = (io, socket) => {
  socket.on('lobby:move', (payload) => {
    // payload: { userId, nickname, position: {x, y, z}, rotationY }
    socket.broadcast.emit('lobby:playerMoved', { socketId: socket.id, ...payload });
  });

  socket.on('lobby:vipEntered', (payload) => {
    // payload: { nickname, vipTier }
    io.emit('lobby:vipNotice', payload);
  });
};
