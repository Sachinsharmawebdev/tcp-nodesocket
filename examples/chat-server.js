// Chat Server Example
const nodeSocket = require('../index');

const users = new Map();

nodeSocket.listen(3000, {
    onConnect(ctx) {
        console.log(`New connection: ${ctx.actorId}`);
        ctx.send('Welcome! Type "login:yourname" to join chat');
    },
    
    onMessage(ctx, message) {
        console.log(`Message from ${ctx.actorId}: ${message}`);
        
        if (message.startsWith('login:')) {
            const username = message.split(':')[1];
            if (username) {
                ctx.setUserId(username);
                users.set(username, ctx.actorId);
                ctx.send(`Welcome ${username}! You can now chat.`);
                nodeSocket.broadcast(`${username} joined the chat`);
            }
        } else if (ctx.userId) {
            nodeSocket.broadcast(`${ctx.userId}: ${message}`);
        } else {
            ctx.send('Please login first: login:yourname');
        }
    },
    
    onDisconnect(ctx) {
        if (ctx.userId) {
            users.delete(ctx.userId);
            nodeSocket.broadcast(`${ctx.userId} left the chat`);
            console.log(`${ctx.userId} disconnected`);
        }
    }
});

console.log('Chat server started on port 3000');
console.log('Connect with: telnet localhost 3000');