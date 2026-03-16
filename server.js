// ============================
// FIREBOY & WATERGIRL SERVER
// server.js
// ============================

const express = require('express');
const http    = require('http');
const { Server } = require('socket.io');
const path    = require('path');

const app    = express();
const server = http.createServer(app);
const io     = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

// rooms[code] = { fire: socketId, water: socketId, level: 0 }
const rooms = {};

io.on('connection', (socket) => {
  console.log('Player connected:', socket.id);

  // --- Join Room ---
  socket.on('joinRoom', ({ room, role }) => {
    room = room.toUpperCase().trim();
    if (!rooms[room]) rooms[room] = { fire: null, water: null, level: 0 };

    const r = rooms[room];

    // Check if role is taken by someone else
    if (role === 'fire' && r.fire && r.fire !== socket.id) {
      socket.emit('error', { msg: 'Fireboy slot is already taken in this room!' });
      return;
    }
    if (role === 'water' && r.water && r.water !== socket.id) {
      socket.emit('error', { msg: 'Watergirl slot is already taken in this room!' });
      return;
    }

    // Assign role
    if (role === 'fire')  r.fire  = socket.id;
    if (role === 'water') r.water = socket.id;

    socket.join(room);
    socket.data.room = room;
    socket.data.role = role;

    const players = [r.fire, r.water].filter(Boolean).length;
    socket.emit('roomJoined', { room, players });

    // Notify other player
    socket.to(room).emit('playerJoined', { players });

    console.log(`[${room}] ${role} joined (${players}/2 players)`);
  });

  // --- Player position update ---
  socket.on('playerUpdate', ({ room, role, x, y, vx, vy, alive, inDoor, facing, animFrame, gems }) => {
    socket.to(room).emit('remoteUpdate', { role, x, y, vx, vy, alive, inDoor, facing, animFrame, gems });
  });

  // --- Respawn ---
  socket.on('respawn', ({ room, role }) => {
    socket.to(room).emit('remoteRespawn', { role });
  });

  // --- Level complete ---
  socket.on('levelComplete', ({ room, level }) => {
    if (rooms[room]) rooms[room].level = level;
    io.to(room).emit('goNextLevel', { level });
    console.log(`[${room}] Level ${level + 1} complete!`);
  });

  // --- Disconnect ---
  socket.on('disconnect', () => {
    const { room, role } = socket.data;
    if (room && rooms[room]) {
      if (role === 'fire')  rooms[room].fire  = null;
      if (role === 'water') rooms[room].water = null;

      const remaining = [rooms[room].fire, rooms[room].water].filter(Boolean).length;
      if (remaining === 0) {
        delete rooms[room];
        console.log(`[${room}] Room deleted (empty)`);
      } else {
        io.to(room).emit('playerLeft', { role });
        console.log(`[${room}] ${role} disconnected`);
      }
    }
    console.log('Player disconnected:', socket.id);
  });

  // --- Leave Room ---
  socket.on('leaveRoom', ({ room }) => {
    socket.leave(room);
    socket.to(room).emit('playerLeft', { role: socket.data.role });
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`\n🔥💧 Fireboy & Watergirl Online Server`);
  console.log(`🚀 Running at http://localhost:${PORT}\n`);
});
