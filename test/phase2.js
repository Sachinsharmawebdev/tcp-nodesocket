const nodeSocket = require('../index');

console.log('Testing Phase 2 features...');

let connectedClients = 0;
let messagesReceived = 0;

nodeSocket.listen(3001, {
    onConnect(ctx) {
        connectedClients++;
        console.log(`Client connected: ${ctx.actorId} (Total: ${connectedClients})`);
        
        // Set user ID for some clients
        if (connectedClients <= 2) {
            ctx.setUserId(`user_${connectedClients}`);
            console.log(`Set userId: user_${connectedClients} for ${ctx.actorId}`);
        }
    },
    
    onMessage(ctx, message) {
        messagesReceived++;
        console.log(`Message ${messagesReceived} from ${ctx.actorId}: ${message}`);
        
        if (message === 'broadcast') {
            nodeSocket.broadcast('Broadcast message to all!');
        } else if (message.startsWith('user:')) {
            const userId = message.split(':')[1];
            nodeSocket.sendToUser(userId, `Direct message to ${userId}`);
        } else {
            ctx.send(`Echo: ${message}`);
        }
    },
    
    onDisconnect(ctx) {
        connectedClients--;
        console.log(`Client disconnected: ${ctx.actorId} (Remaining: ${connectedClients})`);
    }
});

console.log('Phase 2 server listening on port 3001');
console.log('Test commands:');
console.log('- Send "broadcast" to test broadcast');
console.log('- Send "user:user_1" to test direct messaging');

// Show stats every 5 seconds
setInterval(() => {
    if (nodeSocket.native.getStats) {
        const stats = nodeSocket.native.getStats();
        console.log('Stats:', stats);
    }
}, 5000);