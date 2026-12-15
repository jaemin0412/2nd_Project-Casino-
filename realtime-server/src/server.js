require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');

const registerLobbySocket = require('./sockets/lobbySocket');
const registerRoomSocket = require('./sockets/roomSocket');
const registerGameSocket = require('./sockets/gameSocket');
const registerHandMotionSocket = require('./sockets/handMotionSocket');

const app = express();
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

  socket.on('disconnect', () => {
    console.log(`[Socket Disconnected] ${socket.id}`);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Aureum Realtime Server running on http://0.0.0.0:${PORT}`);
});