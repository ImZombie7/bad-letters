import { WebSocketServer } from "ws";

const clients = new Set();

const server = new WebSocketServer({
    port: 8080
});

server.on("connection", (client) => {
    clients.add(client);
    console.log(`Client connected. Active clients: ${clients.size}`);

    client.on("close", () => {
        clients.delete(client);
        console.log(`Client disconnected. Active clients: ${clients.size}`);
    });
});

console.log("WebSocket server listening on port 8080");
