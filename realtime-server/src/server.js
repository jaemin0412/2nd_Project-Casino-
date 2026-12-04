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
const PORT = process.env.PORT || 3000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'aureum-realtime-server' });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: FRONTEND_URL,
    methods: ['GET', 'POST'],
    credentials: true
  }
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

server.listen(PORT, () => {
  console.log(`Aureum Realtime Server running on http://localhost:${PORT}`);
});
