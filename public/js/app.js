const socket = io({
    query: { type: 'dashboard' }
});

const connectionStatus = document.getElementById('connection-status');
const workerGrid = document.getElementById('worker-grid');
const alertsContainer = document.getElementById('alerts-container');
const noWorkersMsg = document.getElementById('no-workers');

socket.on('connect', () => {
    connectionStatus.textContent = 'Connected';
    connectionStatus.classList.add('online');
});

socket.on('disconnect', () => {
    connectionStatus.textContent = 'Disconnected';
    connectionStatus.classList.remove('online');
});

socket.on('worker_status_update', (data) => {
    updateWorkerCard(data.worker_id, { status: data.status, lastSeen: data.lastSeen });
});

socket.on('telemetry_update', (data) => {
    updateWorkerCard(data.worker_id, { 
        telemetry: data.telemetry, 
        status: data.status, 
        lastSeen: data.lastSeen 
    });
});

socket.on('alert_update', (data) => {
    showAlert(data);
    updateWorkerCard(data.worker_id, { status: 'Alert' });
});

function updateWorkerCard(worker_id, data) {
    if (noWorkersMsg) noWorkersMsg.remove();

    let card = document.getElementById(`worker-${worker_id}`);
    if (!card) {
        card = createWorkerCard(worker_id);
        workerGrid.appendChild(card);
    }

    if (data.status) {
        card.setAttribute('data-status', data.status);
        card.querySelector('.status-badge').textContent = data.status;
    }

    if (data.telemetry) {
        card.querySelector('.temp-value').textContent = `${data.telemetry.temperature}°C`;
        card.querySelector('.humidity-value').textContent = `${data.telemetry.humidity}%`;
        card.querySelector('.heat-value').textContent = data.telemetry.heat_risk;
        card.querySelector('.acc-value').textContent = `${data.telemetry.ax}, ${data.telemetry.ay}, ${data.telemetry.az}`;
    }

    if (data.lastSeen) {
        const date = new Date(data.lastSeen);
        card.querySelector('.last-seen-value').textContent = date.toLocaleTimeString();
    }
}

function createWorkerCard(worker_id) {
    const template = `
        <div class="card-header">
            <h2>Worker: ${worker_id}</h2>
            <span class="badge status-badge">Online</span>
        </div>
        <div class="telemetry-grid">
            <div class="telemetry-item">
                <label>Temp</label>
                <span class="value temp-value">--°C</span>
            </div>
            <div class="telemetry-item">
                <label>Humidity</label>
                <span class="value humidity-value">--%</span>
            </div>
            <div class="telemetry-item">
                <label>Heat Risk</label>
                <span class="value heat-value">--</span>
            </div>
            <div class="telemetry-item">
                <label>Acc (X,Y,Z)</label>
                <span class="value acc-value">--, --, --</span>
            </div>
        </div>
        <div class="card-footer">
            <small>Last Seen: <span class="last-seen-value">Just now</span></small>
        </div>
    `;
    const div = document.createElement('div');
    div.id = `worker-${worker_id}`;
    div.className = 'worker-card';
    div.innerHTML = template;
    return div;
}

function showAlert(data) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert-banner ${data.type || 'fall'}`;
    alertDiv.innerHTML = `
        <strong>ALERT [${data.worker_id}]:</strong> ${data.message || 'Fall detected!'}
        <button onclick="this.parentElement.remove()">×</button>
    `;
    alertsContainer.prepend(alertDiv);
    
    // Auto remove after 10s
    setTimeout(() => alertDiv.remove(), 10000);
}
