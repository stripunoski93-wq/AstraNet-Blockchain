const WebSocket = require('ws');

class P2PNode {
  constructor(port, blockchain) {
    this.port = port;
    this.blockchain = blockchain;
    this.peers = new Set();
    this.server = new WebSocket.Server({ port });
    
    console.log(`🌐 P2P Node starting on port ${port}...`);
    this.initServer();
  }

  initServer() {
    this.server.on('connection', (socket) => {
      this.handleConnection(socket);
    });
    
    this.server.on('error', (error) => {
      console.error('❌ P2P Server error:', error.message);
    });
    
    console.log(`✅ P2P Server listening on port ${this.port}`);
  }

  handleConnection(socket) {
    const peerAddress = socket._socket.remoteAddress + ':' + socket._socket.remotePort;
    console.log(`🔗 New peer connected: ${peerAddress}`);
    
    this.peers.add(socket);
    
    // Send current chain to new peer
    this.sendChain(socket);
    
    socket.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        this.handleMessage(data, socket);
      } catch (error) {
        console.error('❌ Invalid message from peer:', error.message);
      }
    });
    
    socket.on('close', () => {
      console.log(`🔌 Peer disconnected: ${peerAddress}`);
      this.peers.delete(socket);
    });
    
    socket.on('error', (error) => {
      console.error(`❌ Peer error (${peerAddress}):`, error.message);
      this.peers.delete(socket);
    });
  }

  handleMessage(data, socket) {
    switch(data.type) {
      case 'CHAIN':
        this.handleChainUpdate(data.chain);
        break;
        
      case 'TRANSACTION':
        console.log(`📨 Received transaction from peer`);
        this.handleTransaction(data.transaction);
        break;
        
      case 'BLOCK':
        console.log(`📦 Received block from peer`);
        this.handleNewBlock(data.block);
        break;
        
      case 'PING':
        socket.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
        break;
        
      case 'GET_CHAIN':
        this.sendChain(socket);
        break;
        
      default:
        console.log(`❓ Unknown message type: ${data.type}`);
    }
  }

  handleChainUpdate(newChain) {
    if (newChain.length > this.blockchain.chain.length) {
      console.log(`📊 Received longer chain (${newChain.length} blocks)`);
      
      // Validate the new chain
      if (this.validateChain(newChain)) {
        console.log(`✅ New chain is valid, replacing current chain`);
        this.blockchain.chain = newChain;
        
        // Broadcast the updated chain to all peers
        this.broadcastChain();
      } else {
        console.log(`❌ Received invalid chain, keeping current chain`);
      }
    } else {
      console.log(`📊 Received chain is not longer (${newChain.length} vs ${this.blockchain.chain.length})`);
    }
  }

  handleTransaction(transaction) {
    // Add transaction to local mempool
    const added = this.blockchain.addTransaction(transaction);
    if (added) {
      // Broadcast to other peers
      this.broadcast({
        type: 'TRANSACTION',
        transaction: transaction
      });
    }
  }

  handleNewBlock(block) {
    const lastBlock = this.blockchain.getLatestBlock();
    
    // Validate block
    if (block.index === lastBlock.index + 1 &&
        block.previousHash === lastBlock.hash &&
        block.hash === this.calculateBlockHash(block)) {
      
      console.log(`✅ Valid block received: #${block.index}`);
      this.blockchain.chain.push(block);
      
      // Broadcast to other peers
      this.broadcast({
        type: 'BLOCK',
        block: block
      });
    } else {
      console.log(`❌ Invalid block received: #${block.index}`);
    }
  }

  sendChain(socket) {
    socket.send(JSON.stringify({
      type: 'CHAIN',
      chain: this.blockchain.chain
    }));
    console.log(`📤 Sent chain (${this.blockchain.chain.length} blocks) to peer`);
  }

  connectToPeer(address) {
    console.log(`🔗 Connecting to peer: ${address}`);
    
    try {
      const socket = new WebSocket(address);
      
      socket.on('open', () => {
        console.log(`✅ Connected to peer: ${address}`);
        this.handleConnection(socket);
      });
      
      socket.on('error', (error) => {
        console.error(`❌ Failed to connect to ${address}:`, error.message);
      });
      
      return socket;
    } catch (error) {
      console.error(`❌ Connection error to ${address}:`, error.message);
      return null;
    }
  }

  broadcast(data) {
    this.peers.forEach((peer) => {
      if (peer.readyState === WebSocket.OPEN) {
        peer.send(JSON.stringify(data));
      }
    });
  }

  broadcastChain() {
    this.broadcast({
      type: 'CHAIN',
      chain: this.blockchain.chain
    });
    console.log(`📣 Broadcast chain to ${this.peers.size} peers`);
  }

  validateChain(chain) {
    // Simple chain validation
    for (let i = 1; i < chain.length; i++) {
      const currentBlock = chain[i];
      const previousBlock = chain[i - 1];
      
      if (currentBlock.previousHash !== previousBlock.hash) {
        return false;
      }
      
      if (currentBlock.hash !== this.calculateBlockHash(currentBlock)) {
        return false;
      }
    }
    
    return true;
  }

  calculateBlockHash(block) {
    const crypto = require('crypto');
    return crypto
      .createHash('sha256')
      .update(
        block.index +
        block.timestamp +
        JSON.stringify(block.transactions) +
        block.previousHash +
        block.nonce
      )
      .digest('hex');
  }

  getPeerCount() {
    return this.peers.size;
  }

  getPeersInfo() {
    const peersInfo = [];
    this.peers.forEach((peer) => {
      if (peer._socket) {
        peersInfo.push({
          address: peer._socket.remoteAddress,
          port: peer._socket.remotePort,
          state: peer.readyState
        });
      }
    });
    return peersInfo;
  }
}

module.exports = P2PNode;
