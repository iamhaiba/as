const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const path = require("path");
const fs = require("fs");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

let players = {};

// Serve static files from current directory (root)
app.use(express.static(__dirname));

// Serve HTML, CSS, JS files directly
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get("/client.js", (req, res) => {
    res.type('application/javascript');
    res.sendFile(path.join(__dirname, 'client.js'));
});

app.get("/styles.css", (req, res) => {
    res.type('text/css');
    res.sendFile(path.join(__dirname, 'styles.css'));
});

wss.on("connection", (ws) => {
    console.log("New player connected");

    const playerId = Date.now();

    // Determine player: first becomes Player1, second becomes Player2
    const isPlayer1 = Object.keys(players).length === 0;
    const playerName = isPlayer1 ? "Player 1" : "Player 2";

    players[playerId] = { ws, choice: null, name: playerName };

    // Send player info
    ws.send(JSON.stringify({
        type: "PLAYER_INFO",
        yourName: playerName
    }));

    // If two players, send opponent info to both
    const ids = Object.keys(players);
    if (ids.length === 2) {
        const [p1, p2] = ids;
        players[p1].ws.send(JSON.stringify({
            type: "OPPONENT",
            opponent: players[p2].name
        }));
        players[p2].ws.send(JSON.stringify({
            type: "OPPONENT",
            opponent: players[p1].name
        }));
    } else {
        ws.send(JSON.stringify({
            type: "WAITING",
            message: "Waiting for opponent..."
        }));
    }

    ws.on("message", (message) => {
        try {
            const data = JSON.parse(message);
            if (data.type === "CHOICE") {
                players[playerId].choice = data.choice;
                console.log(`${playerName} chose: ${data.choice}`);
                checkGameResult();
            }
        } catch (error) {
            console.error('Error parsing message:', error);
        }
    });

    ws.on("close", () => {
        console.log(`${playerName} disconnected`);
        delete players[playerId];
        
        // Notify remaining player
        const remainingPlayers = Object.values(players);
        remainingPlayers.forEach(player => {
            player.ws.send(JSON.stringify({
                type: "WAITING",
                message: "Opponent disconnected. Waiting for new player..."
            }));
        });
    });
});

function checkGameResult() {
    const playerIds = Object.keys(players);

    if (playerIds.length === 2) {
        const [p1, p2] = playerIds;
        const choice1 = players[p1].choice;
        const choice2 = players[p2].choice;

        if (choice1 && choice2) {
            let result;

            if (choice1 === choice2) {
                result = "DRAW!";
            } else if (
                (choice1 === 'rock' && choice2 === 'scissor') ||
                (choice1 === 'paper' && choice2 === 'rock') ||
                (choice1 === 'scissor' && choice2 === 'paper')
            ) {
                result = "PLAYER 1 WINS!";
            } else {
                result = "PLAYER 2 WINS!";
            }

            // Send result to both players
            players[p1].ws.send(JSON.stringify({ type: "RESULT", result }));
            players[p2].ws.send(JSON.stringify({ type: "RESULT", result }));

            // Reset choices
            players[p1].choice = null;
            players[p2].choice = null;
        }
    }
}

// Get port from environment or use 3000
const PORT = process.env.PORT || 3000;

// Bind to 0.0.0.0 for external connections
server.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ Server is running on port ${PORT}`);
    console.log(`✅ WebSocket available at ws://0.0.0.0:${PORT}`);
    console.log(`✅ HTTP available at http://0.0.0.0:${PORT}`);
});