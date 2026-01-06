const net = require('net');
const { EventEmitter } = require('events');

class JSRuntime extends EventEmitter {
  constructor() {
    super();
    this.server = null;
    this.actors = new Map();
    this.userToActor = new Map();
    this.actorCounter = 0;
    this.messageQueue = new Map(); // Actor mailbox
  }

  listen(port, options = {}) {
    if (!options.onConnect) throw new Error('onConnect handler required');
    if (!options.onMessage) throw new Error('onMessage handler required');
    if (!options.onDisconnect) throw new Error('onDisconnect handler required');
    
    this.options = options;
    this.server = net.createServer();
    
    this.server.on('connection', (socket) => {
      this.handleConnection(socket);
    });
    
    this.server.listen(port, () => {
      console.log(`nodeSocket listening on port ${port}`);
    });
    
    return true;
  }

  handleConnection(socket) {
    const actorId = `actor_${++this.actorCounter}`;
    this.messageQueue.set(actorId, []);
    
    const ctx = {
      actorId,
      userId: null,
      send: (payload) => {
        this.sendToActor(actorId, payload);
      },
      close: () => {
        socket.end();
      },
      setUserId: (userId) => {
        ctx.userId = userId;
        this.userToActor.set(userId, actorId);
      }
    };
    
    this.actors.set(actorId, { socket, ctx, buffer: '' });
    
    socket.on('data', (data) => {
      this.processData(actorId, data);
    });
    
    socket.on('close', () => {
      this.handleDisconnect(actorId);
    });
    
    socket.on('error', (err) => {
      console.error(`Actor ${actorId} error:`, err.message);
      this.handleDisconnect(actorId);
    });
    
    // Call onConnect with proper context
    setImmediate(() => {
      this.options.onConnect(ctx);
    });
  }

  processData(actorId, data) {
    const actor = this.actors.get(actorId);
    if (!actor) return;
    
    actor.buffer += data.toString();
    
    // Process complete messages (split by newlines)
    let lines = actor.buffer.split('\n');
    actor.buffer = lines.pop(); // Keep incomplete line in buffer
    
    for (const line of lines) {
      const message = line.trim();
      if (message) {
        this.enqueueMessage(actorId, message);
      }
    }
    
    this.processMessageQueue(actorId);
  }

  enqueueMessage(actorId, message) {
    const queue = this.messageQueue.get(actorId);
    if (queue) {
      queue.push(message);
    }
  }

  processMessageQueue(actorId) {
    const queue = this.messageQueue.get(actorId);
    const actor = this.actors.get(actorId);
    
    if (!queue || !actor) return;
    
    // Process all queued messages
    while (queue.length > 0) {
      const message = queue.shift();
      setImmediate(() => {
        this.options.onMessage(actor.ctx, message);
      });
    }
  }

  sendToActor(actorId, payload) {
    const actor = this.actors.get(actorId);
    if (actor && actor.socket.writable) {
      actor.socket.write(payload + '\n');
      return true;
    }
    return false;
  }

  handleDisconnect(actorId) {
    const actor = this.actors.get(actorId);
    if (actor) {
      // Remove from user mapping
      if (actor.ctx.userId) {
        this.userToActor.delete(actor.ctx.userId);
      }
      
      // Clean up
      this.actors.delete(actorId);
      this.messageQueue.delete(actorId);
      
      // Call onDisconnect
      setImmediate(() => {
        this.options.onDisconnect(actor.ctx);
      });
    }
  }

  sendToUser(userId, payload) {
    const actorId = this.userToActor.get(userId);
    if (actorId) {
      return this.sendToActor(actorId, payload);
    }
    return false;
  }

  broadcast(payload) {
    let sent = 0;
    for (const [actorId, actor] of this.actors) {
      if (this.sendToActor(actorId, payload)) {
        sent++;
      }
    }
    return sent > 0;
  }

  isOnline(userId) {
    return this.userToActor.has(userId);
  }

  getStats() {
    return {
      connections: this.actors.size,
      users: this.userToActor.size,
      totalMessages: Array.from(this.messageQueue.values())
        .reduce((sum, queue) => sum + queue.length, 0)
    };
  }
}

module.exports = JSRuntime;