// scripts/monitor.js
const axios = require('axios');
const config = require('../config/network.json');

const API_URL = `http://localhost:${config.apiPort}`;

async function monitor() {
  console.log('📊 AstraNet Monitor');
  console.log('='.repeat(50));
  
  try {
    // Check health
    const health = await axios.get(`${API_URL}/health`);
    console.log('🏥 Health:', health.data.status);
    
    // Get chain stats
    const stats = await axios.get(`${API_URL}/api/v1/chain/stats`);
    const data = stats.data;
    
    console.log('📦 Blockchain Stats:');
    console.log(`   Blocks: ${data.stats.totalBlocks}`);
    console.log(`   Transactions: ${data.stats.totalTransactions}`);
    console.log(`   Pending TXs: ${data.stats.pendingTransactions}`);
    console.log(`   Supply: ${data.stats.totalSupply} ${config.symbol}`);
    console.log(`   Burned: ${data.stats.burnedTokens} ${config.symbol}`);
    console.log(`   Difficulty: ${data.stats.currentDifficulty}`);
    
    // Get network stats
    const network = await axios.get(`${API_URL}/api/v1/network/stats`);
    console.log('\n🌐 Network Stats:');
    console.log(`   Peers: ${network.data.peers.connected}`);
    console.log(`   Database size: ${network.data.database.totalSizeMB} MB`);
    
    // Get NFT stats if available
    try {
      const nftStats = await axios.get(`${API_URL}/api/v1/nft/stats`);
      console.log('\n🎨 NFT Stats:');
      console.log(`   Total NFTs: ${nftStats.data.stats.total}`);
      Object.entries(nftStats.data.stats.byRarity).forEach(([rarity, count]) => {
        console.log(`   ${rarity}: ${count}`);
      });
    } catch (error) {
      console.log('\n🎨 NFT Stats: Not available');
    }
    
  } catch (error) {
    console.log('❌ Monitor error:', error.message);
    console.log('   Make sure the server is running on port', config.apiPort);
  }
  
  console.log('='.repeat(50));
}

// Run monitor every 30 seconds
setInterval(monitor, 30000);

// Run immediately
monitor();

console.log('🔄 Monitoring every 30 seconds. Press Ctrl+C to stop.');
