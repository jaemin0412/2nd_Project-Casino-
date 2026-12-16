require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const path = require('path');

const registerLobbySocket = require('./sockets/lobbySocket');
const registerRoomSocket = require('./sockets/roomSocket');
const registerGameSocket = require('./sockets/gameSocket');
const registerHandMotionSocket = require('./sockets/handMotionSocket');

const distPath = path.join(__dirname, '../../Desktop/2nd_Project(Casino)/dist');
const app = express();
app.use(express.static(distPath));
const PORT = process.env.PORT || 8081;

const allowedOrigins = (
  process.env.FRONTEND_URL || 'http://10.5.5.14:8081,http://localhost:8081'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`Not allowed by CORS: ${origin}`));
  },
  credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'aureum-realtime-server' });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

io.on('connection', (socket) => {
  console.log(`[Socket Connected] ${socket.id}`);

  registerLobbySocket(io, socket);
  registerRoomSocket(io, socket);
  registerGameSocket(io, socket);
  registerHandMotionSocket(io, socket);

  // 채팅 메시지 수신 및 브로드캐스트
  socket.on('chat:send', (payload = {}) => {
    const rawText = String(payload.message ?? '').trim();
    if (!rawText) return;

    const chatData = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      socketId: socket.id,
      nickname: payload.nickname || 'Guest',
      roomId: payload.roomId || 'lobby',
      scope: payload.scope === 'room' ? 'room' : 'all',
      message: rawText.slice(0, 150),
      timestamp: new Date().toLocaleTimeString('ko-KR', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
    };

    console.log(`[CHAT][${chatData.scope}] ${chatData.nickname}: ${chatData.message}`);
    io.emit('chat:message', chatData);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket Disconnected] ${socket.id}`);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Aureum Realtime Server running on http://0.0.0.0:${PORT}`);
});