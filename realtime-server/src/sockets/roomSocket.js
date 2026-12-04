// 초대코드 방 입장/퇴장, 좌석 착석, 테이블 채팅
module.exports = (io, socket) => {
  socket.on('room:join', ({ roomId, user }) => {
    socket.join(`room:${roomId}`);
    io.to(`room:${roomId}`).emit('room:userJoined', { socketId: socket.id, user });
  });

  socket.on('room:leave', ({ roomId, userId }) => {
    socket.leave(`room:${roomId}`);
    io.to(`room:${roomId}`).emit('room:userLeft', { socketId: socket.id, userId });
  });

  socket.on('room:chat', ({ roomId, nickname, message }) => {
    io.to(`room:${roomId}`).emit('room:chatMessage', {
      nickname,
      message,
      timestamp: Date.now()
    });
  });
};
