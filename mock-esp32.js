const { io } = require("socket.io-client");

const SERVER_URL = "http://localhost:3000";
const AUTH_TOKEN = "safeband-token-123";
const WORKER_ID = "WORKER_001";

const socket = io(SERVER_URL, {
  auth: { token: AUTH_TOKEN }
});

socket.on("connect", () => {
  console.log("Connected to server as device");
  
  // Register device
  socket.emit("register", {
    worker_id: WORKER_ID,
    device_type: "ESP32_MOCK"
  });

  // Start sending telemetry every 5 seconds
  setInterval(sendTelemetry, 5000);
});

socket.on("connect_ack", (data) => {
  console.log("Registration acknowledged:", data);
});

socket.on("pong", (data) => {
  console.log("Server pong:", data);
});

socket.on("disconnect", () => {
  console.log("Disconnected from server");
});

function sendTelemetry() {
  const telemetry = {
    worker_id: WORKER_ID,
    temperature: (25 + Math.random() * 5).toFixed(1),
    humidity: (50 + Math.random() * 10).toFixed(1),
    ax: (Math.random() * 2 - 1).toFixed(2),
    ay: (Math.random() * 2 - 1).toFixed(2),
    az: (Math.random() * 2 - 1).toFixed(2),
    fall_detected: false,
    heat_risk: "Low",
    timestamp: Date.now()
  };

  console.log("Sending telemetry:", telemetry);
  socket.emit("telemetry", telemetry);
}

// Simulate an alert after 12 seconds
setTimeout(() => {
    console.log("Simulating FALL ALERT!");
    socket.emit("alert", {
        worker_id: WORKER_ID,
        type: "fall",
        message: "Sudden impact detected! High probability of fall."
    });
    
    // Also update telemetry with fall_detected: true
    socket.emit("telemetry", {
        worker_id: WORKER_ID,
        temperature: 26.5,
        humidity: 55,
        ax: 0.1,
        ay: 0.1,
        az: -9.8,
        fall_detected: true,
        heat_risk: "Low",
        timestamp: Date.now()
    });
}, 12000);
