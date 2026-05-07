# SafeBand Cloud Dashboard

A real-time, cloud-hosted dashboard for monitoring SafeBand wearable devices. Built with **Node.js**, **Express**, **Socket.IO**, and **Handlebars**.

## 🚀 Features

- **Real-Time Telemetry:** Live updates for temperature, humidity, and accelerometer data (ax, ay, az).
- **Instant Alerts:** Immediate visual notifications on the dashboard when a fall or heat risk is detected.
- **Worker Status Monitoring:** Automatically tracks worker connectivity (Online/Offline) with a 10-second timeout.
- **Device Authentication:** Secure device connection using token-based identification.
- **Multi-Device Support:** Server handles multiple concurrent workers/devices.
- **Modern UI:** Clean, responsive grid layout with pulse animations for alert states.

## 🛠 Tech Stack

- **Backend:** Node.js, Express
- **Real-Time:** Socket.IO (WebSockets)
- **Frontend:** Handlebars (Server-side rendering), Vanilla JS (Client-side updates), CSS3
- **Mocking:** Node.js script for device simulation

## 📥 Installation

1. **Clone the repository:**
   ```bash
   git clone <your-repo-url>
   cd safeband-dashboard
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Environment Variables (Optional):**
   Create a `.env` file or set environment variables:
   - `PORT`: Server port (default: 3000)
   - `AUTH_TOKEN`: Secret token for ESP32 connection (default: `safeband-token-123`)

## 🚦 Getting Started

### 1. Start the Server
```bash
node server.js
```
The dashboard will be accessible at `http://localhost:3000`.

### 2. Simulate a Device (for testing)
Open a new terminal and run:
```bash
node mock-esp32.js
```
This script will:
- Connect to the server using the default auth token.
- Register as `WORKER_001`.
- Send telemetry every 5 seconds.
- Trigger a simulated **Fall Alert** after 12 seconds.

## 🔌 ESP32 Integration Guide

### Socket.IO Event Contract

#### 1. Connection & Registration
Devices must connect with a token and immediately emit a `register` event.

- **Handshake Auth:** `{ "token": "safeband-token-123" }`
- **Register Event:** `socket.emit('register', { "worker_id": "ESP32_01", "device_type": "SafeBand_V1" })`

#### 2. Telemetry Update (Every 3-5 seconds)
- **Event:** `telemetry`
- **Payload:**
  ```json
  {
    "worker_id": "ESP32_01",
    "temperature": 28.5,
    "humidity": 55.0,
    "ax": 0.01,
    "ay": -0.05,
    "az": 0.98,
    "fall_detected": false,
    "heat_risk": "Low",
    "timestamp": 1625097600000
  }
  ```

#### 3. Immediate Alert
- **Event:** `alert`
- **Payload:**
  ```json
  {
    "worker_id": "ESP32_01",
    "type": "fall",
    "message": "Sudden impact detected!"
  }
  ```

## ☁️ Deployment

This project is optimized for quick deployment on platforms like **Render**, **Railway**, or **Fly.io**.

1. Connect your GitHub repository to the hosting platform.
2. Set the build command to `npm install`.
3. Set the start command to `node server.js`.
4. Ensure the `AUTH_TOKEN` environment variable matches your ESP32 configuration.

## 📜 License

This project is open-source and available under the [ISC License](LICENSE).
