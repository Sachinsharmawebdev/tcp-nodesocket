let nodeSocket;

try {
  // Try to load native addon first
  nodeSocket = require('./build/Release/nodeSocket');
} catch (err) {
  // Fallback to JavaScript implementation
  console.log('Native addon not available, using JavaScript fallback');
  const JSRuntime = require('./src/js_runtime_v2');
  nodeSocket = { Runtime: JSRuntime };
}

class Runtime {
  constructor() {
    this.native = new nodeSocket.Runtime();
  }

  listen(port, options = {}) {
    if (!options.onConnect) throw new Error('onConnect handler required');
    if (!options.onMessage) throw new Error('onMessage handler required');
    if (!options.onDisconnect) throw new Error('onDisconnect handler required');
    
    return this.native.listen(port, {
      onConnect: options.onConnect,
      onMessage: options.onMessage,
      onDisconnect: options.onDisconnect,
      onStatusChange: options.onStatusChange || (() => {})
    });
  }

  sendToUser(userId, payload) {
    return this.native.sendToUser(userId, payload);
  }

  broadcast(payload) {
    return this.native.broadcast(payload);
  }

  isOnline(userId) {
    return this.native.isOnline(userId);
  }
}

module.exports = new Runtime();