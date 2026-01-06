const net = require('net');
const { EventEmitter } = require('events');

class JSRuntime extends EventEmitter {
  constructor() {
    super();
    this.server = null;
    this.actors = new Map();
    this.userToActor = new Map();
    this.actorCounter = 0;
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
    
    const ctx = {
      actorId,
      userId: null,
      send: (payload) => {
        socket.write(payload + '\\n');
      },
      close: () => {
        socket.end();
      }
    };
    
    this.actors.set(actorId, { socket, ctx });
    
    socket.on('data', (data) => {
      const message = data.toString().trim();
      this.options.onMessage(ctx, message);
    });
    
    socket.on('close', () => {
      this.actors.delete(actorId);
      if (ctx.userId) {
        this.userToActor.delete(ctx.userId);
      }
      this.options.onDisconnect(ctx);
    });
    
    socket.on('error', (err) => {
      console.error('Socket error:', err);
      this.actors.delete(actorId);
    });
    
    this.options.onConnect(ctx);
  }

  sendToUser(userId, payload) {
    const actorId = this.userToActor.get(userId);
    if (actorId && this.actors.has(actorId)) {
      const actor = this.actors.get(actorId);
      actor.ctx.send(payload);
      return true;
    }
    return false;
  }

  broadcast(payload) {
    for (const [actorId, actor] of this.actors) {
      actor.ctx.send(payload);
    }
    return true;
  }

  isOnline(userId) {
    return this.userToActor.has(userId);
  }
}

module.exports = JSRuntime;