// Client Example
const NodeSocketClient = require('../client');

async function runClient() {
    const client = new NodeSocketClient('localhost', 3000);
    
    client.on('connect', () => {
        console.log('Connected to server');
        
        // Login to chat
        client.send('login:TestUser');
        
        // Send some messages
        setTimeout(() => client.send('Hello everyone!'), 1000);
        setTimeout(() => client.send('How is everyone doing?'), 2000);
    });
    
    client.on('message', (message) => {
        console.log('Received:', message);
    });
    
    client.on('disconnect', () => {
        console.log('Disconnected from server');
    });
    
    client.on('error', (err) => {
        console.error('Client error:', err.message);
    });
    
    try {
        await client.connect();
        
        // Keep client running for 10 seconds
        setTimeout(() => {
            client.disconnect();
            process.exit(0);
        }, 10000);
        
    } catch (err) {
        console.error('Failed to connect:', err.message);
    }
}

runClient();