// Get WebSocket URL
function getWebSocketUrl() {
    // If running locally
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        return 'ws://localhost:3000';
    }
    // On Render - use current host with wss:// for HTTPS
    const protocol = window.location.protocol === 'https:' ? 'wss://' : 'ws://';
    return protocol + window.location.host;
}

let socket = null;

// Connect to WebSocket
function connect() {
    socket = new WebSocket(getWebSocketUrl());
    
    socket.onopen = function() {
        console.log('✅ Connected to game server');
        updateStatus('Connected! Waiting for opponent...');
    };
    
    socket.onerror = function(error) {
        console.error('WebSocket error:', error);
        updateStatus('Connection error');
    };
    
    socket.onclose = function() {
        console.log('Disconnected from server');
        updateStatus('Disconnected. Refresh page to reconnect.');
    };
    
    socket.onmessage = function(event) {
        try {
            const data = JSON.parse(event.data);
            console.log('Game message:', data);
            
            if (data.type === 'PLAYER_INFO') {
                updateStatus(`You are ${data.yourName}`);
            }
            else if (data.type === 'OPPONENT') {
                updateStatus(`Playing against ${data.opponent}`);
            }
            else if (data.type === 'WAITING') {
                updateStatus(data.message);
            }
            else if (data.type === 'RESULT') {
                document.getElementById('result').innerText = `Game Result: ${data.result}`;
                updateStatus('Play again!');
            }
        } catch (e) {
            console.error('Error parsing message:', e);
        }
    };
}

// Update status display
function updateStatus(message) {
    const statusElement = document.getElementById('status');
    if (statusElement) {
        statusElement.innerText = message;
    }
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
    connect();
    
    // Set up choice buttons
    document.querySelectorAll('.choice').forEach(button => {
        button.addEventListener('click', function() {
            const choice = this.dataset.choice;
            
            // Animation
            this.style.transform = 'scale(1.5)';
            setTimeout(() => this.style.transform = 'scale(1)', 300);
            
            // Send choice to server
            if (socket && socket.readyState === WebSocket.OPEN) {
                socket.send(JSON.stringify({ type: 'CHOICE', choice }));
                updateStatus('Waiting for opponent...');
                document.getElementById('result').innerText = '';
            } else {
                updateStatus('Not connected. Refresh page.');
            }
        });
    });
});