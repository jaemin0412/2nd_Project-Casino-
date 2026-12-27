const { createHmac, randomBytes } = require('node:crypto');
const springClient = require('./springClient');

async function sessionUser(cookie) {
  const { data } = await springClient.get('/auth/me', {
    headers: { Cookie: cookie },
    timeout: 3000,
    maxRedirects: 0,
  });
  if (!data?.success || !data.data?.userId) return null;
  return String(data.data.userId);
}

function iceServers(userId) {
  const stun = process.env.POKER_VOICE_STUN_URL ?? 'stun:stun.l.google.com:19302';
  const result = stun ? [{ urls: stun }] : [];
  const turn = process.env.POKER_VOICE_TURN_URL;
  const secret = process.env.POKER_VOICE_TURN_SECRET;
  if (turn && secret) {
    // coturn의 공유 비밀은 서버에 두고 만료되는 접속 정보만 브라우저에 전달합니다.
    const username = Math.floor(Date.now() / 1000 + 3600) + ':' + userId;
    const credential = createHmac('sha1', secret).update(username).digest('base64');
    result.push({ urls: turn.split(',').map(url => url.trim()), username, credential });
  }
  return result;
}

function registerVoiceSession(app, io, findSeat, allowedOrigins) {
  app.post('/casino/voice/session', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!allowedOrigins.includes(req.get('origin')) || !req.is('application/json')) {
      return res.sendStatus(403);
    }
    const { socketId, roomId } = req.body || {};
    const socket = typeof socketId === 'string' && io.sockets.sockets.get(socketId);
    const cookieName = process.env.POKER_VOICE_SESSION_COOKIE || 'JSESSIONID';
    const cookie = req.get('cookie')?.split(';').map(part => part.trim())
      .find(part => part.startsWith(cookieName + '='));
    if (!cookie) return res.sendStatus(401);
    const seat = socket && findSeat(socket);
    if (!seat || seat.roomId !== roomId) return res.sendStatus(403);
    const now = Date.now();
    const previous = socket.data.voiceSessionRequest;
    if (previous?.roomId === roomId && previous.until > now) return res.sendStatus(429);
    socket.data.voiceSessionRequest = { roomId, until: now + 3000 };

    try {
      const userId = await sessionUser(cookie);
      const currentSeat = findSeat(socket, userId);
      if (!userId || !currentSeat || currentSeat.roomId !== seat.roomId) return res.sendStatus(403);
      // 티켓은 이 소켓에서 한 번만 쓸 수 있고, 발급 후 15초가 지나면 만료됩니다.
      const ticket = randomBytes(24).toString('hex');
      socket.data.voiceTicket = { ticket, userId, cookie, roomId: seat.roomId, expires: Date.now() + 15000 };
      return res.json({ ticket, iceServers: iceServers(userId) });
    } catch (error) {
      return res.sendStatus(error.response?.status === 401 ? 401 : 503);
    }
  });
}

module.exports = { registerVoiceSession, sessionUser };
