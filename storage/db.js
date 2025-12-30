const fs = require('fs');
const path = require('path');

class Database {
  constructor() {
    this.dataDir = path.join(__dirname, '../data');
    this.initStorage();
    console.log(`💾 Database initialized at ${this.dataDir}`);
  }

  initStorage() {
    const directories = [
      'chain',
      'transactions',
      'wallets',
      'nfts',
      'logs',
      'backups',
      'peers'
    ];

    directories.forEach(dir => {
      const dirPath = path.join(this.dataDir, dir);
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
        console.log(`📁 Created directory: ${dirPath}`);
      }
    });
  }

  // Chain storage
  saveChain(chain) {
    const filePath = path.join(this.dataDir, 'chain/blockchain.json');
    const success = this.saveToFile(filePath, chain);
    
    if (success) {
      console.log(`💾 Chain saved: ${chain.length} blocks`);
      this.createBackup('chain');
    }
    
    return success;
  }

  loadChain() {
    const filePath = path.join(this.dataDir, 'chain/blockchain.json');
    const chain = this.loadFromFile(filePath);
    
    if (chain) {
      console.log(`📖 Chain loaded: ${chain.length} blocks`);
    } else {
      console.log(`📖 No chain found, starting fresh`);
    }
    
    return chain;
  }

  // Transaction storage
  saveTransaction(tx) {
    if (!tx || !tx.hash) {
      console.log('❌ Cannot save transaction without hash');
      return false;
    }
    
    const filePath = path.join(this.dataDir, 'transactions', `${tx.hash}.json`);
    const success = this.saveToFile(filePath, tx);
    
    if (success) {
      console.log(`💾 Transaction saved: ${tx.hash.substring(0, 16)}...`);
    }
    
    return success;
  }

  getTransaction(hash) {
    const filePath = path.join(this.dataDir, 'transactions', `${hash}.json`);
    const tx = this.loadFromFile(filePath);
    
    if (tx) {
      console.log(`📖 Transaction loaded: ${hash.substring(0, 16)}...`);
    }
    
    return tx;
  }

  getTransactionsByAddress(address, limit = 100) {
    const transactions = [];
    const txDir = path.join(this.dataDir, 'transactions');
    
    if (!fs.existsSync(txDir)) {
      return transactions;
    }
    
    const files = fs.readdirSync(txDir);
    
    for (const file of files) {
      if (file.endsWith('.json')) {
        const filePath = path.join(txDir, file);
        const tx = this.loadFromFile(filePath);
        
        if (tx && (tx.from === address || tx.to === address)) {
          transactions.push(tx);
          
          if (transactions.length >= limit) {
            break;
          }
        }
      }
    }
    
    console.log(`📖 Loaded ${transactions.length} transactions for ${address}`);
    return transactions.sort((a, b) => b.timestamp - a.timestamp);
  }

  // Wallet storage
  saveWallet(address, walletData) {
    const filePath = path.join(this.dataDir, 'wallets', `${address}.json`);
    const success = this.saveToFile(filePath, walletData);
    
    if (success) {
      console.log(`💾 Wallet saved: ${address}`);
    }
    
    return success;
  }

  loadWallet(address) {
    const filePath = path.join(this.dataDir, 'wallets', `${address}.json`);
    const wallet = this.loadFromFile(filePath);
    
    if (wallet) {
      console.log(`📖 Wallet loaded: ${address}`);
    }
    
    return wallet;
  }

  // Peer storage
  savePeer(peer) {
    const filePath = path.join(this.dataDir, 'peers', `${peer.address}.json`);
    const success = this.saveToFile(filePath, peer);
    
    if (success) {
      console.log(`💾 Peer saved: ${peer.address}`);
    }
    
    return success;
  }

  loadPeers() {
    const peers = [];
    const peersDir = path.join(this.dataDir, 'peers');
    
    if (!fs.existsSync(peersDir)) {
      return peers;
    }
    
    const files = fs.readdirSync(peersDir);
    
    files.forEach(file => {
      if (file.endsWith('.json')) {
        const filePath = path.join(peersDir, file);
        const peer = this.loadFromFile(filePath);
        if (peer) {
          peers.push(peer);
        }
      }
    });
    
    console.log(`📖 Loaded ${peers.length} peers`);
    return peers;
  }

  // Backup system
  createBackup(type = 'full') {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.join(this.dataDir, 'backups', `${timestamp}_${type}`);
    
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    try {
      // Copy data based on backup type
      if (type === 'full') {
        this.copyDirectory(this.dataDir, backupDir, ['backups']);
      } else if (type === 'chain') {
        const chainSource = path.join(this.dataDir, 'chain');
        const chainTarget = path.join(backupDir, 'chain');
        this.copyDirectory(chainSource, chainTarget);
      }
      
      console.log(`💾 Backup created: ${backupDir}`);
      
      // Cleanup old backups
      this.cleanupOldBackups();
      
      return backupDir;
    } catch (error) {
      console.error(`❌ Backup failed:`, error.message);
      return null;
    }
  }

  copyDirectory(source, target, exclude = []) {
    if (!fs.existsSync(source)) {
      return;
    }
    
    if (!fs.existsSync(target)) {
      fs.mkdirSync(target, { recursive: true });
    }
    
    const items = fs.readdirSync(source);
    
    items.forEach(item => {
      if (exclude.includes(item)) {
        return;
      }
      
      const sourcePath = path.join(source, item);
      const targetPath = path.join(target, item);
      
      if (fs.statSync(sourcePath).isDirectory()) {
        this.copyDirectory(sourcePath, targetPath);
      } else {
        fs.copyFileSync(sourcePath, targetPath);
      }
    });
  }

  cleanupOldBackups() {
    const backupsDir = path.join(this.dataDir, 'backups');
    if (!fs.existsSync(backupsDir)) {
      return;
    }

    const backups = fs.readdirSync(backupsDir)
      .map(backup => ({
        name: backup,
        path: path.join(backupsDir, backup),
        time: fs.statSync(path.join(backupsDir, backup)).mtime.getTime()
      }))
      .sort((a, b) => b.time - a.time);

    // Keep only 10 most recent backups
    backups.slice(10).forEach(backup => {
      try {
        fs.rmSync(backup.path, { recursive: true, force: true });
        console.log(`🧹 Removed old backup: ${backup.name}`);
      } catch (error) {
        console.error(`❌ Failed to remove backup ${backup.name}:`, error.message);
      }
    });
  }

  // Logging
  log(message, level = 'INFO') {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] [${level}] ${message}\n`;
    
    const logFile = path.join(this.dataDir, 'logs', `${new Date().toISOString().split('T')[0]}.log`);
    
    try {
      fs.appendFileSync(logFile, logEntry, 'utf8');
      console.log(logEntry.trim());
    } catch (error) {
      console.error(`❌ Failed to write log:`, error.message);
    }
  }

  // Helper methods
  saveToFile(filePath, data) {
    try {
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
      return true;
    } catch (error) {
      this.log(`Failed to save file ${filePath}: ${error.message}`, 'ERROR');
      return false;
    }
  }

  loadFromFile(filePath) {
    try {
      if (fs.existsSync(filePath)) {
        const data = fs.readFileSync(filePath, 'utf8');
        return JSON.parse(data);
      }
    } catch (error) {
      this.log(`Failed to load file ${filePath}: ${error.message}`, 'ERROR');
    }
    return null;
  }

  // Database statistics
  getStats() {
    const stats = {
      chainSize: 0,
      transactionCount: 0,
      walletCount: 0,
      nftCount: 0,
      backupCount: 0,
      peerCount: 0,
      totalSize: 0
    };

    // Calculate sizes
    const calculateDirSize = (dir) => {
      let size = 0;
      if (!fs.existsSync(dir)) return 0;
      
      const items = fs.readdirSync(dir);
      items.forEach(item => {
        const itemPath = path.join(dir, item);
        const stat = fs.statSync(itemPath);
        
        if (stat.isDirectory()) {
          size += calculateDirSize(itemPath);
        } else {
          size += stat.size;
        }
      });
      
      return size;
    };

    // Chain stats
    const chain = this.loadChain();
    if (chain && Array.isArray(chain)) {
      stats.chainSize = chain.length;
    }

    // Count transactions
    const txDir = path.join(this.dataDir, 'transactions');
    if (fs.existsSync(txDir)) {
      stats.transactionCount = fs.readdirSync(txDir).length;
    }

    // Count wallets
    const walletDir = path.join(this.dataDir, 'wallets');
    if (fs.existsSync(walletDir)) {
      stats.walletCount = fs.readdirSync(walletDir).length;
    }

    // Count NFTs
    const nftDir = path.join(this.dataDir, 'nfts');
    if (fs.existsSync(nftDir)) {
      stats.nftCount = fs.readdirSync(nftDir).length;
    }

    // Count backups
    const backupDir = path.join(this.dataDir, 'backups');
    if (fs.existsSync(backupDir)) {
      stats.backupCount = fs.readdirSync(backupDir).length;
    }

    // Count peers
    const peerDir = path.join(this.dataDir, 'peers');
    if (fs.existsSync(peerDir)) {
      stats.peerCount = fs.readdirSync(peerDir).length;
    }

    // Total size
    stats.totalSize = calculateDirSize(this.dataDir);
    
    // Format sizes
    stats.totalSizeMB = (stats.totalSize / (1024 * 1024)).toFixed(2);
    
    return stats;
  }
}

module.exports = Database;
