const Block = require('./block');
const Mempool = require('./mempool');
const Difficulty = require('./difficulty');
const config = require('../config/network.json');

class Blockchain {
  constructor() {
    this.chain = [this.createGenesis()];
    this.mempool = new Mempool();
    this.difficulty = config.initialDifficulty;
    this.totalSupply = 0;
    this.burnedTokens = 0;
    
    console.log(`Blockchain initialized`);
    console.log(`Genesis block created`);
    console.log(`Initial difficulty: ${this.difficulty}`);
    console.log(`Max supply: ${config.maxSupply} ${config.symbol}`);
  }

  createGenesis() {
    const genesisBlock = new Block(
      0,
      Date.now(),
      [{
        from: 'genesis',
        to: 'foundation',
        amount: config.genesisAllocation || 2100000,
        message: 'Genesis allocation',
        timestamp: Date.now()
      }],
      "0"
    );
    
    genesisBlock.hash = genesisBlock.calculateHash();
    genesisBlock.difficulty = this.difficulty;
    
    return genesisBlock;
  }

  getLatestBlock() {
    return this.chain[this.chain.length - 1];
  }

  addTransaction(tx) {
    if (!tx) {
      console.log('Transaction is null');
      return false;
    }
    
    if (!tx.from || !tx.to) {
      console.log('Transaction missing from/to address');
      return false;
    }
    
    if (tx.amount <= 0 && tx.type !== 'nft_mint' && tx.type !== 'nft_transfer') {
      console.log('Transaction amount must be positive');
      return false;
    }
    
    if (tx.from !== 'system' && tx.from !== 'genesis') {
      const balance = this.getBalance(tx.from);
      if (balance < tx.amount) {
        console.log(`Insufficient balance: ${tx.from} has ${balance}, needs ${tx.amount}`);
        return false;
      }
    }
    
    tx.timestamp = tx.timestamp || Date.now();
    tx.hash = this.calculateTransactionHash(tx);
    
    const success = this.mempool.add(tx);
    if (success) {
      console.log(`Transaction added: ${tx.hash.substring(0, 16)}...`);
    }
    
    return success;
  }

  calculateTransactionHash(tx) {
    const crypto = require('crypto');
    return crypto
      .createHash('sha256')
      .update(
        tx.from +
        tx.to +
        tx.amount +
        tx.timestamp +
        (tx.type || '') +
        (tx.nftId || '')
      )
      .digest('hex');
  }

  validateTransaction(tx) {
    return tx && 
           tx.from && 
           tx.to && 
           (tx.amount >= 0 || tx.type === 'nft_mint' || tx.type === 'nft_transfer') &&
           tx.hash === this.calculateTransactionHash(tx);
  }

  mineBlock(minerAddress) {
    console.log(`Starting to mine block ${this.chain.length}...`);
    
    if (this.totalSupply >= config.maxSupply) {
      console.log('Max supply reached, no more mining possible');
      return null;
    }
    
    const burnAmount = config.blockReward * config.burnPercent / 100;
    const minerReward = config.blockReward - burnAmount;
    
    console.log(`Block reward: ${config.blockReward} ${config.symbol}`);
    console.log(`Burn amount: ${burnAmount} ${config.symbol}`);
    console.log(`Miner reward: ${minerReward} ${config.symbol}`);
    
    const rewardTx = {
      from: 'system',
      to: minerAddress,
      amount: minerReward,
      type: 'mining_reward',
      timestamp: Date.now()
    };
    rewardTx.hash = this.calculateTransactionHash(rewardTx);
    
    const transactions = this.mempool.getTransactionsForBlock(50);
    transactions.push(rewardTx);
    
    if (burnAmount > 0) {
      const burnTx = {
        from: 'system',
        to: config.burnAddress || '0x0000000000000000000000000000000000000000',
        amount: burnAmount,
        type: 'burn',
        timestamp: Date.now()
      };
      burnTx.hash = this.calculateTransactionHash(burnTx);
      transactions.push(burnTx);
    }
    
    const block = new Block(
      this.chain.length,
      Date.now(),
      transactions,
      this.getLatestBlock().hash
    );
    
    block.mine(this.difficulty);
    block.difficulty = this.difficulty;
    
    this.chain.push(block);
    this.totalSupply += minerReward;
    this.burnedTokens += burnAmount;
    
    this.difficulty = Difficulty.adjust(this.chain, config.blockTimeTarget);
    
    this.mempool.clear();
    
    console.log(`Block ${block.index} added to chain`);
    console.log(`New chain length: ${this.chain.length}`);
    console.log(`Total supply: ${this.totalSupply} ${config.symbol}`);
    console.log(`Total burned: ${this.burnedTokens} ${config.symbol}`);
    
    return block;
  }

  isValid() {
    console.log(`Validating blockchain with ${this.chain.length} blocks...`);
    
    if (this.chain.length === 0) {
      console.log('Empty chain');
      return false;
    }
    
    const genesis = this.chain[0];
    if (genesis.index !== 0) {
      console.log('Genesis block has wrong index');
      return false;
    }
    if (genesis.previousHash !== "0") {
      console.log('Genesis block has wrong previous hash');
      return false;
    }
    
    const genesisHash = genesis.calculateHash();
    if (genesis.hash !== genesisHash) {
      console.log('Genesis block hash is invalid');
      console.log(`Expected: ${genesisHash}`);
      console.log(`Got: ${genesis.hash}`);
      return false;
    }
    
    for (let i = 1; i < this.chain.length; i++) {
      const currentBlock = this.chain[i];
      const previousBlock = this.chain[i - 1];
      
      if (currentBlock.previousHash !== previousBlock.hash) {
        console.log(`Block ${i} has incorrect previous hash`);
        console.log(`Expected: ${previousBlock.hash}`);
        console.log(`Got: ${currentBlock.previousHash}`);
        return false;
      }
      
      const calculatedHash = currentBlock.calculateHash();
      if (currentBlock.hash !== calculatedHash) {
        console.log(`Block ${i} has invalid hash`);
        console.log(`Expected: ${calculatedHash}`);
        console.log(`Got: ${currentBlock.hash}`);
        return false;
      }
      
      for (const tx of currentBlock.transactions) {
        if (!this.validateTransaction(tx)) {
          console.log(`Invalid transaction in block ${i}`);
          return false;
        }
      }
    }
    
    console.log(`Blockchain is valid!`);
    return true;
  }

  getBalance(address) {
    let balance = 0;
    
    for (const block of this.chain) {
      for (const tx of block.transactions) {
        if (tx.to === address) {
          balance += tx.amount || 0;
        }
        if (tx.from === address && tx.from !== 'system' && tx.from !== 'genesis') {
          balance -= tx.amount || 0;
        }
      }
    }
    
    for (const tx of this.mempool.getAllTransactions()) {
      if (tx.from === address) {
        balance -= tx.amount || 0;
      }
    }
    
    return balance;
  }

  recalculateSupply() {
    console.log('Recalculating supply from blockchain...');
    
    let total = 0;
    let burned = 0;
    
    for (const block of this.chain) {
      for (const tx of block.transactions) {
        if (tx.type === 'mining_reward') {
          total += tx.amount || 0;
        } else if (tx.type === 'burn') {
          burned += tx.amount || 0;
        } else if (tx.from === 'genesis' && tx.amount) {
          total += tx.amount;
        }
      }
    }
    
    this.totalSupply = total;
    this.burnedTokens = burned;
    
    console.log(`Total Supply: ${this.totalSupply} ${config.symbol}`);
    console.log(`Burned: ${this.burnedTokens} ${config.symbol}`);
    console.log(`Circulating: ${this.totalSupply - this.burnedTokens} ${config.symbol}`);
    
    return { totalSupply: this.totalSupply, burnedTokens: this.burnedTokens };
  }

  getBlockByIndex(index) {
    if (index >= 0 && index < this.chain.length) {
      return this.chain[index];
    }
    return null;
  }

  getBlockByHash(hash) {
    return this.chain.find(block => block.hash === hash);
  }

  getTransactionsByAddress(address) {
    const transactions = [];
    
    for (const block of this.chain) {
      for (const tx of block.transactions) {
        if (tx.from === address || tx.to === address) {
          transactions.push({
            ...tx,
            blockIndex: block.index,
            blockHash: block.hash,
            confirmed: true
          });
        }
      }
    }
    
    for (const tx of this.mempool.getAllTransactions()) {
      if (tx.from === address || tx.to === address) {
        transactions.push({
          ...tx,
          blockIndex: null,
          blockHash: null,
          confirmed: false
        });
      }
    }
    
    return transactions.sort((a, b) => b.timestamp - a.timestamp);
  }

  getNetworkStats() {
    let totalTransactions = 0;
    for (const block of this.chain) {
      totalTransactions += block.transactions.length;
    }
    
    const pendingTransactions = this.mempool.getTransactionCount();
    
    return {
      totalBlocks: this.chain.length,
      totalTransactions: totalTransactions,
      pendingTransactions: pendingTransactions,
      totalSupply: this.totalSupply,
      burnedTokens: this.burnedTokens,
      circulatingSupply: this.totalSupply - this.burnedTokens,
      currentDifficulty: this.difficulty,
      mempoolSize: pendingTransactions,
      lastBlockHash: this.getLatestBlock().hash,
      lastBlockTime: this.getLatestBlock().timestamp
    };
  }
}

module.exports = Blockchain;
