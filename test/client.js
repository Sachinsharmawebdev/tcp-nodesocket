const net = require('net');

console.log('Connecting to nodeSocket server...');

const client = net.createConnection({ port: 3000 }, () => {
    console.log('Connected to server');
    
    // Send test message
    client.write('Hello from test client');
    
    setTimeout(() => {
        client.write('Second message');
    }, 1000);
    
    setTimeout(() => {
        client.end();
        console.log('Client disconnected');
        process.exit(0);
    }, 2000);
});

client.on('data', (data) => {
    console.log('Received from server:', data.toString().trim());
});

client.on('error', (err) => {
    console.error('Client error:', err.message);
});

client.on('close', () => {
    console.log('Connection closed');
});