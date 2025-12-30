const express = require('express');
const Blockchain = require('../blockchain/blockchain');
const P2PNode = require('../p2p/node');
const NFTGenerator = require('../ai/nftMint');
const Database = require('../storage/db');
const config = require('../config/network.json');

const app = express();
app.use(express.json());

console.log('🚀 Initializing AstraNet Mainnet...');
console.log('==========================================');

const blockchain = new Blockchain();
const p2pNode = new P2PNode(config.p2pPort, blockchain);
const nftGenerator = new NFTGenerator();
const database = new Database();

const savedChain = database.loadChain();
if (savedChain && savedChain.length > 0) {
  console.log('📖 Loading saved blockchain from storage...');
  blockchain.chain = savedChain;
  console.log(`✅ Loaded ${savedChain.length} blocks from storage`);
  
  // FIX: Recalculate supply after loading chain
  blockchain.recalculateSupply();
}

console.log('🌐 Setting up API routes...');

app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: Date.now(),
    service: 'AstraNet Mainnet API',
    version: '1.0.0',
    network: config.networkName,
    symbol: config.symbol
  });
});

app.get('/api/v1/chain', (req, res) => {
  res.json({
    success: true,
    chain: blockchain.chain,
    length: blockchain.chain.length
  });
});

app.get('/api/v1/chain/latest', (req, res) => {
  res.json({
    success: true,
    block: blockchain.getLatestBlock()
  });
});

app.get('/api/v1/chain/validate', (req, res) => {
  const isValid = blockchain.isValid();
  res.json({
    success: true,
    isValid: isValid,
    message: isValid ? 'Chain is valid' : 'Chain is invalid'
  });
});

app.get('/api/v1/chain/stats', (req, res) => {
  const stats = blockchain.getNetworkStats();
  res.json({
    success: true,
    stats: stats
  });
});

app.get('/api/v1/block/:index', (req, res) => {
  const block = blockchain.getBlockByIndex(parseInt(req.params.index));
  if (block) {
    res.json({
      success: true,
      block: block
    });
  } else {
    res.status(404).json({
      success: false,
      message: 'Block not found'
    });
  }
});

app.get('/api/v1/block/hash/:hash', (req, res) => {
  const block = blockchain.getBlockByHash(req.params.hash);
  if (block) {
    res.json({
      success: true,
      block: block
    });
  } else {
    res.status(404).json({
      success: false,
      message: 'Block not found'
    });
  }
});

app.get('/api/v1/address/:address/balance', (req, res) => {
  const balance = blockchain.getBalance(req.params.address);
  res.json({
    success: true,
    address: req.params.address,
    balance: balance,
    symbol: config.symbol
  });
});

app.get('/api/v1/address/:address/transactions', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const transactions = blockchain.getTransactionsByAddress(req.params.address);
  res.json({
    success: true,
    address: req.params.address,
    transactions: transactions.slice(0, limit),
    total: transactions.length
  });
});

app.post('/api/v1/transaction/create', (req, res) => {
  const { from, to, amount, signature } = req.body;
  
  if (!from || !to || !amount) {
    return res.status(400).json({
      success: false,
      message: 'Missing required fields: from, to, amount'
    });
  }
  
  const transaction = {
    from: from,
    to: to,
    amount: parseFloat(amount),
    timestamp: Date.now(),
    signature: signature || 'unsigned'
  };
  
  const success = blockchain.addTransaction(transaction);
  
  if (success) {
    database.saveTransaction(transaction);
    p2pNode.broadcast({ type: 'TRANSACTION', transaction });
    
    res.json({
      success: true,
      message: 'Transaction added to mempool',
      transaction: transaction
    });
  } else {
    res.status(400).json({
      success: false,
      message: 'Invalid transaction'
    });
  }
});

app.get('/api/v1/transaction/:hash', (req, res) => {
  const tx = database.getTransaction(req.params.hash);
  if (tx) {
    res.json({
      success: true,
      transaction: tx
    });
  } else {
    res.status(404).json({
      success: false,
      message: 'Transaction not found'
    });
  }
});

app.post('/api/v1/mine', (req, res) => {
  const { miner } = req.body;
  
  if (!miner) {
    return res.status(400).json({
      success: false,
      message: 'Miner address is required'
    });
  }
  
  const block = blockchain.mineBlock(miner);
  
  if (block) {
    database.saveChain(blockchain.chain);
    p2pNode.broadcast({ type: 'BLOCK', block });
    
    res.json({
      success: true,
      message: 'Block mined successfully',
      block: block,
      reward: config.blockReward * (1 - config.burnPercent / 100)
    });
  } else {
    res.status(400).json({
      success: false,
      message: 'Mining failed'
    });
  }
});

app.post('/api/v1/nft/mint', (req, res) => {
  const { prompt, owner } = req.body;
  
  if (!prompt || !owner) {
    return res.status(400).json({
      success: false,
      message: 'Prompt and owner address are required'
    });
  }
  
  try {
    const nft = nftGenerator.generateNFT(prompt, owner);
    
    const nftTransaction = {
      from: 'system',
      to: owner,
      amount: 0,
      type: 'nft_mint',
      nftId: nft.id,
      nftHash: nft.metadataHash,
      timestamp: Date.now(),
      signature: 'system_signed'
    };
    
    blockchain.addTransaction(nftTransaction);
    database.saveTransaction(nftTransaction);
    
    res.json({
      success: true,
      message: 'NFT minted successfully',
      nft: nft
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'NFT minting failed',
      error: error.message
    });
  }
});

app.get('/api/v1/nft/stats', (req, res) => {
  try {
    const stats = nftGenerator.getNFTStats();
    res.json({
      success: true,
      stats: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching NFT stats',
      error: error.message
    });
  }
});

app.get('/api/v1/nft/owner/:address', (req, res) => {
  const nfts = nftGenerator.listNFTsByOwner(req.params.address);
  
  res.json({
    success: true,
    owner: req.params.address,
    nfts: nfts,
    count: nfts.length
  });
});

app.get('/api/v1/nft/:id', (req, res) => {
  const nft = nftGenerator.loadNFT(req.params.id);
  
  if (nft) {
    res.json({
      success: true,
      nft: nft
    });
  } else {
    res.status(404).json({
      success: false,
      message: 'NFT not found'
    });
  }
});

app.post('/api/v1/nft/transfer', (req, res) => {
  const { nftId, from, to, signature } = req.body;
  
  if (!nftId || !from || !to || !signature) {
    return res.status(400).json({
      success: false,
      message: 'All fields are required'
    });
  }
  
  const success = nftGenerator.transferNFT(nftId, from, to);
  
  if (success) {
    const transferTransaction = {
      from: from,
      to: to,
      amount: 0,
      type: 'nft_transfer',
      nftId: nftId,
      timestamp: Date.now(),
      signature: signature
    };
    
    blockchain.addTransaction(transferTransaction);
    database.saveTransaction(transferTransaction);
    
    res.json({
      success: true,
      message: 'NFT transferred successfully'
    });
  } else {
    res.status(400).json({
      success: false,
      message: 'NFT transfer failed'
    });
  }
});

app.get('/api/v1/network/peers', (req, res) => {
  const peers = p2pNode.getPeersInfo();
  
  res.json({
    success: true,
    peerCount: p2pNode.getPeerCount(),
    peers: peers,
    port: config.p2pPort
  });
});

app.post('/api/v1/network/connect', (req, res) => {
  const { address } = req.body;
  
  if (!address) {
    return res.status(400).json({
      success: false,
      message: 'Peer address is required'
    });
  }
  
  try {
    const socket = p2pNode.connectToPeer(address);
    
    if (socket) {
      database.savePeer({
        address: address,
        connectedAt: Date.now(),
        lastSeen: Date.now()
      });
      
      res.json({
        success: true,
        message: `Connecting to peer: ${address}`
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to connect to peer'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to connect to peer',
      error: error.message
    });
  }
});

app.get('/api/v1/network/stats', (req, res) => {
  const dbStats = database.getStats();
  const chainStats = blockchain.getNetworkStats();
  
  res.json({
    success: true,
    network: {
      name: config.networkName,
      symbol: config.symbol,
      consensus: config.consensus
    },
    blockchain: chainStats,
    database: dbStats,
    peers: {
      connected: p2pNode.getPeerCount(),
      stored: dbStats.peerCount
    }
  });
});

app.get('/api/v1/database/stats', (req, res) => {
  const stats = database.getStats();
  
  res.json({
    success: true,
    stats: stats
  });
});

app.post('/api/v1/database/backup', (req, res) => {
  const { type } = req.body || { type: 'full' };
  
  const backupPath = database.createBackup(type);
  
  if (backupPath) {
    res.json({
      success: true,
      message: 'Backup created successfully',
      backupPath: backupPath
    });
  } else {
    res.status(500).json({
      success: false,
      message: 'Backup failed'
    });
  }
});

app.use((err, req, res, next) => {
  console.error('❌ API Error:', err.stack);
  database.log(`API Error: ${err.message}`, 'ERROR');
  
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found'
  });
});

const PORT = config.apiPort || 3000;
app.listen(PORT, () => {
  console.log('==========================================');
  console.log(`🚀 AstraNet Mainnet API Started`);
  console.log(`📍 API Port: ${PORT}`);
  console.log(`🔗 P2P Port: ${config.p2pPort}`);
  console.log(`📛 Symbol: ${config.symbol}`);
  console.log(`⛏️  Consensus: ${config.consensus}`);
  console.log(`💰 Block Reward: ${config.blockReward} ${config.symbol}`);
  console.log(`🔥 Burn Rate: ${config.burnPercent}%`);
  console.log(`📊 Max Supply: ${config.maxSupply} ${config.symbol}`);
  console.log('==========================================');
  console.log(`🌐 API Endpoints:`);
  console.log(`   http://localhost:${PORT}/health`);
  console.log(`   http://localhost:${PORT}/api/v1/chain`);
  console.log(`   http://localhost:${PORT}/api/v1/chain/stats`);
  console.log(`   http://localhost:${PORT}/api/v1/network/stats`);
  console.log('==========================================');
  console.log(`💡 Try these commands:`);
  console.log(`   curl http://localhost:${PORT}/health`);
  console.log(`   curl http://localhost:${PORT}/api/v1/chain/stats`);
  console.log('==========================================');
});
