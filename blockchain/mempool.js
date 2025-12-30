class Mempool {
  constructor() {
    this.transactions = [];
    this.maxSize = 1000;
  }

  add(transaction) {
    if (this.transactions.length >= this.maxSize) {
      console.log('⚠️ Mempool full, removing oldest transaction');
      this.transactions.shift();
    }
    
    this.transactions.push(transaction);
    console.log(`📝 Transaction added to mempool. Total: ${this.transactions.length}`);
    return true;
  }

  clear() {
    const clearedCount = this.transactions.length;
    this.transactions = [];
    console.log(`🧹 Cleared ${clearedCount} transactions from mempool`);
  }

  getTransactionCount() {
    return this.transactions.length;
  }

  getAllTransactions() {
    return this.transactions;
  }

  getTransactionsForBlock(limit = 10) {
    return this.transactions.slice(0, limit);
  }
}

module.exports = Mempool;
