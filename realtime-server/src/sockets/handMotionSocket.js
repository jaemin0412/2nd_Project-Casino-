// 3D 손 모델 관절 좌표 실시간 경량 중계 (DB 저장 없이 메모리/소켓만 사용)
module.exports = (io, socket) => {
  socket.on('hand:motion', ({ roomId, userId, landmarks, gesture }) => {
    // 같은 테이블 유저에게만 브로드캐스트 (클라이언트 측에서 15~30fps 쓰로틀링 권장)
    socket.to(`room:${roomId}`).emit('hand:motionUpdate', {
      userId,
      landmarks,
      gesture
    });
  });
};
