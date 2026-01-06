const net = require('net');
const { EventEmitter } = require('events');

class NodeSocketClient extends EventEmitter {
    constructor(host = 'localhost', port = 3000) {
        super();
        this.host = host;
        this.port = port;
        this.socket = null;
        this.connected = false;
        this.buffer = '';
    }
    
    connect() {
        return new Promise((resolve, reject) => {
            this.socket = net.createConnection(this.port, this.host, () => {
                this.connected = true;
                this.emit('connect');
                resolve();
            });
            
            this.socket.on('data', (data) => {
                this.buffer += data.toString();
                let lines = this.buffer.split('\\n');
                this.buffer = lines.pop();
                
                for (const line of lines) {
                    const message = line.trim();
                    if (message) {
                        this.emit('message', message);
                    }
                }
            });
            
            this.socket.on('close', () => {
                this.connected = false;
                this.emit('disconnect');
            });
            
            this.socket.on('error', (err) => {
                this.emit('error', err);
                reject(err);
            });
        });
    }
    
    send(message) {
        if (this.socket && this.connected) {
            this.socket.write(message + '\\n');
            return true;
        }
        return false;
    }
    
    disconnect() {
        if (this.socket) {
            this.socket.end();
        }
    }
    
    isConnected() {
        return this.connected;
    }
}

module.exports = NodeSocketClient;