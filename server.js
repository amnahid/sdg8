const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const hbs = require('hbs');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Adjust for production
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;
const AUTH_TOKEN = process.env.AUTH_TOKEN || 'safeband-token-123';
const OFFLINE_TIMEOUT = 10000; // 10 seconds

// In-memory data store for workers
// Key: worker_id, Value: { socketId, deviceType, lastSeen, status, telemetry: {} }
const workers = new Map();

// Express & Handlebars Setup
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  // Convert workers map to array for initial render if needed
  const workerList = Array.from(workers.values());
  res.render('dashboard', { workers: workerList });
});

// Socket.IO Logic
io.on('connection', (socket) => {
  const token = socket.handshake.auth.token || socket.handshake.query.token;
  const isDashboard = socket.handshake.query.type === 'dashboard';

  console.log(`New connection: ${socket.id} (Type: ${isDashboard ? 'Dashboard' : 'Device'})`);

  if (!isDashboard && token !== AUTH_TOKEN) {
    console.warn(`Unauthorized device connection attempt: ${socket.id}`);
    socket.disconnect();
    return;
  }

  socket.on('register', (data) => {
    const { worker_id, device_type } = data;
    if (!worker_id) return;

    workers.set(worker_id, {
      worker_id,
      socketId: socket.id,
      device_type: device_type || 'ESP32',
      lastSeen: Date.now(),
      status: 'Online',
      telemetry: {}
    });

    console.log(`Worker registered: ${worker_id}`);
    io.emit('worker_status_update', { worker_id, status: 'Online', lastSeen: Date.now() });
    socket.emit('connect_ack', { status: 'success' });
  });

  socket.on('telemetry', (data) => {
    const { worker_id, temperature, humidity, ax, ay, az, fall_detected, heat_risk } = data;
    if (!worker_id) return;

    const worker = workers.get(worker_id);
    if (worker) {
      console.log(`Telemetry received from ${worker_id}: Temp=${temperature}°C`);
      worker.lastSeen = Date.now();
      worker.status = (fall_detected || worker.status === 'Alert') ? 'Alert' : 'Online';
      worker.telemetry = { temperature, humidity, ax, ay, az, fall_detected, heat_risk };
      
      io.emit('telemetry_update', { 
        worker_id, 
        telemetry: worker.telemetry,
        status: worker.status,
        lastSeen: worker.lastSeen
      });
    }
  });

  socket.on('status_ping', (data) => {
    const { worker_id } = data;
    if (!worker_id) return;

    const worker = workers.get(worker_id);
    if (worker) {
      worker.lastSeen = Date.now();
      socket.emit('pong', { timestamp: Date.now() });
    }
  });

  socket.on('alert', (data) => {
    const { worker_id, type, message } = data;
    if (!worker_id) return;

    const worker = workers.get(worker_id);
    if (worker) {
      console.log(`ALERT received from ${worker_id}: ${message}`);
      worker.lastSeen = Date.now();
      worker.status = 'Alert';
      io.emit('alert_update', { worker_id, type, message, timestamp: Date.now() });
    }
  });

  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
    // We don't mark offline immediately because ESP32 might reconnect
    // The interval check will handle the actual timeout
  });
});

// Worker Status Monitor (Check for timeouts)
setInterval(() => {
  const now = Date.now();
  workers.forEach((worker, worker_id) => {
    if (worker.status !== 'Offline' && (now - worker.lastSeen) > OFFLINE_TIMEOUT) {
      worker.status = 'Offline';
      console.log(`Worker ${worker_id} went offline (timeout)`);
      io.emit('worker_status_update', { 
        worker_id, 
        status: 'Offline', 
        lastSeen: worker.lastSeen 
      });
    }
  });
}, 2000);

server.listen(PORT, () => {
  console.log(`SafeBand Server running on port ${PORT}`);
});
