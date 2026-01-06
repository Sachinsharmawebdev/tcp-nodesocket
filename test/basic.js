const nodeSocket = require('../index');

console.log('Testing nodeSocket library...');

try {
    nodeSocket.listen(3000, {
        onConnect(ctx) {
            console.log(`Client connected: ${ctx.actorId}`);
        },
        
        onMessage(ctx, message) {
            console.log(`Message from ${ctx.actorId}: ${message}`);
            ctx.send(`Echo: ${message}`);
        },
        
        onDisconnect(ctx) {
            console.log(`Client disconnected: ${ctx.actorId}`);
        },
        
        onStatusChange(ctx, status) {
            console.log(`Status change for ${ctx.actorId}: ${status}`);
        }
    });
    
    console.log('Server listening on port 3000');
    console.log('Use: telnet localhost 3000 to test');
    
} catch (error) {
    console.error('Error starting server:', error.message);
    console.log('Run "npm run build" first to compile the native addon');
}