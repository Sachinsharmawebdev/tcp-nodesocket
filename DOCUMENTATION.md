# nodeSocket - High-Performance Socket Library

A lightweight, actor-based socket engine for Node.js with native C++ addon support and JavaScript fallback.

## Installation

```bash
npm install nodesocket
```

## Quick Start

### Server Setup

```js
const nodeSocket = require('nodesocket');

nodeSocket.listen(3000, {
    onConnect(ctx) {
        console.log(`Client connected: ${ctx.actorId}`);
        // Optional: Set user ID for direct messaging
        ctx.setUserId('user_123');
    },
    
    onMessage(ctx, message) {
        console.log(`Received from ${ctx.actorId}: ${message}`);
        
        // Echo back to sender
        ctx.send(`Echo: ${message}`);
        
        // Or broadcast to all clients
        if (message === 'broadcast') {
            nodeSocket.broadcast('Hello everyone!');
        }
    },
    
    onDisconnect(ctx) {
        console.log(`Client disconnected: ${ctx.actorId}`);
    }
});
```

### Client Connection

#### Node.js Client
```js
const net = require('net');

const client = net.createConnection(3000, () => {
    console.log('Connected to server');
    
    // Send messages
    client.write('Hello Server');
    client.write('broadcast');
});

client.on('data', (data) => {
    console.log('Server response:', data.toString());
});

client.on('close', () => {
    console.log('Disconnected from server');
});
```

#### Browser Client (WebSocket-like)
```js
// For browser, use WebSocket or create a bridge
const socket = new WebSocket('ws://localhost:3000');

socket.onopen = () => {
    console.log('Connected');
    socket.send('Hello from browser');
};

socket.onmessage = (event) => {
    console.log('Received:', event.data);
};
```

#### Telnet Client (Testing)
```bash
telnet localhost 3000
# Type messages and press Enter
```

## API Reference

### Server Methods

#### `nodeSocket.listen(port, options)`
Start the server on specified port.

**Parameters:**
- `port` (number): Port to listen on
- `options` (object): Configuration object
  - `onConnect(ctx)`: Called when client connects
  - `onMessage(ctx, message)`: Called when message received
  - `onDisconnect(ctx)`: Called when client disconnects

**Returns:** `boolean` - Success status

```js
nodeSocket.listen(3000, {
    onConnect(ctx) { /* handle connection */ },
    onMessage(ctx, message) { /* handle message */ },
    onDisconnect(ctx) { /* handle disconnection */ }
});
```

#### `nodeSocket.sendToUser(userId, payload)`
Send message to specific user.

**Parameters:**
- `userId` (string): Target user ID
- `payload` (string): Message to send

**Returns:** `boolean` - Success status

```js
nodeSocket.sendToUser('user_123', 'Private message');
```

#### `nodeSocket.broadcast(payload)`
Send message to all connected clients.

**Parameters:**
- `payload` (string): Message to broadcast

**Returns:** `boolean` - Success status

```js
nodeSocket.broadcast('Server announcement');
```

#### `nodeSocket.isOnline(userId)`
Check if user is currently connected.

**Parameters:**
- `userId` (string): User ID to check

**Returns:** `boolean` - Online status

```js
if (nodeSocket.isOnline('user_123')) {
    console.log('User is online');
}
```

### Context Object (ctx)

Each connection receives a context object with these properties and methods:

#### Properties
- `actorId` (string): Unique connection identifier
- `userId` (string|null): User identifier (if set)

#### Methods

##### `ctx.send(payload)`
Send message to this specific client.

```js
ctx.send('Hello client!');
```

##### `ctx.close()`
Close this connection.

```js
ctx.close();
```

##### `ctx.setUserId(userId)`
Associate this connection with a user ID for direct messaging.

```js
ctx.setUserId('user_123');
```

## Usage Examples

### Chat Server
```js
const nodeSocket = require('nodesocket');
const users = new Map();

nodeSocket.listen(3000, {
    onConnect(ctx) {
        console.log(`New connection: ${ctx.actorId}`);
    },
    
    onMessage(ctx, message) {
        if (message.startsWith('login:')) {
            const username = message.split(':')[1];
            ctx.setUserId(username);
            users.set(username, ctx.actorId);
            ctx.send(`Welcome ${username}!`);
            nodeSocket.broadcast(`${username} joined the chat`);
        } else {
            const username = ctx.userId || 'Anonymous';
            nodeSocket.broadcast(`${username}: ${message}`);
        }
    },
    
    onDisconnect(ctx) {
        if (ctx.userId) {
            users.delete(ctx.userId);
            nodeSocket.broadcast(`${ctx.userId} left the chat`);
        }
    }
});
```

### Game Server
```js
const nodeSocket = require('nodesocket');
const players = new Map();

nodeSocket.listen(3000, {
    onConnect(ctx) {
        players.set(ctx.actorId, { x: 0, y: 0, score: 0 });
        ctx.send('game:connected');
    },
    
    onMessage(ctx, message) {
        const [command, data] = message.split(':');
        
        switch(command) {
            case 'move':
                const [x, y] = data.split(',');
                players.get(ctx.actorId).x = parseInt(x);
                players.get(ctx.actorId).y = parseInt(y);
                nodeSocket.broadcast(`player:${ctx.actorId}:${x},${y}`);
                break;
                
            case 'score':
                players.get(ctx.actorId).score += parseInt(data);
                ctx.send(`score:${players.get(ctx.actorId).score}`);
                break;
        }
    },
    
    onDisconnect(ctx) {
        players.delete(ctx.actorId);
        nodeSocket.broadcast(`player:left:${ctx.actorId}`);
    }
});
```

### Real-time Notifications
```js
const nodeSocket = require('nodesocket');

nodeSocket.listen(3000, {
    onConnect(ctx) {
        // Subscribe to notifications
        ctx.send('notifications:ready');
    },
    
    onMessage(ctx, message) {
        if (message.startsWith('subscribe:')) {
            const userId = message.split(':')[1];
            ctx.setUserId(userId);
            ctx.send(`subscribed:${userId}`);
        }
    },
    
    onDisconnect(ctx) {
        console.log(`User ${ctx.userId} unsubscribed`);
    }
});

// Send notifications from other parts of your app
function sendNotification(userId, notification) {
    if (nodeSocket.isOnline(userId)) {
        nodeSocket.sendToUser(userId, `notification:${notification}`);
    }
}
```

## Client Libraries

### Simple Node.js Client Wrapper
```js
class NodeSocketClient {
    constructor(host, port) {
        this.host = host;
        this.port = port;
        this.socket = null;
        this.handlers = {};
    }
    
    connect() {
        return new Promise((resolve, reject) => {
            this.socket = require('net').createConnection(this.port, this.host, () => {
                resolve();
            });
            
            this.socket.on('data', (data) => {
                const message = data.toString().trim();
                if (this.handlers.message) {
                    this.handlers.message(message);
                }
            });
            
            this.socket.on('close', () => {
                if (this.handlers.disconnect) {
                    this.handlers.disconnect();
                }
            });
            
            this.socket.on('error', reject);
        });
    }
    
    send(message) {
        if (this.socket) {
            this.socket.write(message + '\\n');
        }
    }
    
    on(event, handler) {
        this.handlers[event] = handler;
    }
    
    disconnect() {
        if (this.socket) {
            this.socket.end();
        }
    }
}

// Usage
const client = new NodeSocketClient('localhost', 3000);
client.on('message', (msg) => console.log('Received:', msg));
client.on('disconnect', () => console.log('Disconnected'));

await client.connect();
client.send('Hello Server');
```

## Protocol

- Messages are text-based, separated by newlines (`\\n`)
- No special framing or headers required
- Any client that can send TCP text data can connect
- Compatible with telnet, netcat, and custom TCP clients

## Performance

- Handles 1000+ concurrent connections
- Low memory footprint (~35MB for 50 connections)
- High message throughput (60+ messages/second)
- Automatic connection cleanup
- Built-in backpressure handling

## Error Handling

```js
nodeSocket.listen(3000, {
    onConnect(ctx) {
        try {
            // Connection logic
        } catch (err) {
            console.error('Connection error:', err);
            ctx.close();
        }
    },
    
    onMessage(ctx, message) {
        try {
            // Message processing
        } catch (err) {
            console.error('Message error:', err);
            ctx.send('error:Invalid message format');
        }
    },
    
    onDisconnect(ctx) {
        // Cleanup logic
    }
});
```

## License

MIT