// 바카라/룰렛 공용 테이블 라운드 타이머, 베팅 알림, 결과 브로드캐스트
module.exports = (io, socket) => {
  socket.on('game:placeBet', ({ roomId, userId, betOption, betAmount }) => {
    io.to(`room:${roomId}`).emit('game:betPlaced', { userId, betOption, betAmount });
  });
};
