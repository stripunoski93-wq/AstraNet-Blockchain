const crypto = require('crypto');

class Block {
  constructor(index, timestamp, transactions, previousHash = '') {
    this.index = index;
    this.timestamp = timestamp;
    this.transactions = transactions;
    this.previousHash = previousHash;
    this.nonce = 0;
    this.hash = this.calculateHash();
  }

  calculateHash() {
    return crypto
      .createHash('sha256')
      .update(
        this.index +
        this.timestamp +
        JSON.stringify(this.transactions) +
        this.previousHash +
        this.nonce
      )
      .digest('hex');
  }

  mine(difficulty) {
    console.log(`⛏️ Mining block ${this.index} with difficulty ${difficulty}...`);
    
    const startTime = Date.now();
    
    while (
      this.hash.substring(0, difficulty) !== 
      Array(difficulty + 1).join("0")
    ) {
      this.nonce++;
      this.hash = this.calculateHash();
    }
    
    const endTime = Date.now();
    const miningTime = (endTime - startTime) / 1000;
    
    console.log(`✅ Block ${this.index} mined in ${miningTime}s`);
    console.log(`🔗 Hash: ${this.hash}`);
    console.log(`🎯 Nonce: ${this.nonce}`);
    
    return this.hash;
  }
}

module.exports = Block;

