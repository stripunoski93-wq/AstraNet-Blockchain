// scripts/deploy.js
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 AstraNet Deployment Script');
console.log('='.repeat(50));

function runCommand(command) {
  console.log(`▶ ${command}`);
  try {
    const output = execSync(command, { stdio: 'inherit' });
    return true;
  } catch (error) {
    console.log(`❌ Command failed: ${command}`);
    return false;
  }
}

// Step 1: Check system requirements
console.log('\n1️⃣ Checking system requirements...');
if (!runCommand('node --version')) {
  console.log('❌ Node.js is required');
  process.exit(1);
}

if (!runCommand('npm --version')) {
  console.log('❌ npm is required');
  process.exit(1);
}

// Step 2: Install dependencies
console.log('\n2️⃣ Installing dependencies...');
if (!runCommand('npm install')) {
  console.log('❌ Failed to install dependencies');
  process.exit(1);
}

// Step 3: Create data directories
console.log('\n3️⃣ Creating data directories...');
const dirs = [
  'data/chain',
  'data/transactions', 
  'data/wallets',
  'data/nfts',
  'data/logs',
  'data/backups',
  'data/peers'
];

dirs.forEach(dir => {
  const dirPath = path.join(__dirname, '..', dir);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`   Created: ${dir}`);
  }
});

// Step 4: Create genesis block if needed
console.log('\n4️⃣ Checking for existing blockchain...');
const chainFile = path.join(__dirname, '../data/chain/blockchain.json');
if (!fs.existsSync(chainFile)) {
  console.log('   No existing chain found, creating genesis block...');
  if (!runCommand('node scripts/genesis.js')) {
    console.log('❌ Failed to create genesis block');
    process.exit(1);
  }
} else {
  console.log('   Existing chain found, skipping genesis creation');
}

// Step 5: Check ports
console.log('\n5️⃣ Checking port availability...');
const config = require('../config/network.json');
try {
  const checkPort = (port) => {
    try {
      execSync(`lsof -Pi :${port} -sTCP:LISTEN -t`, { stdio: 'ignore' });
      return false;
    } catch {
      return true;
    }
  };

  if (!checkPort(config.apiPort)) {
    console.log(`❌ Port ${config.apiPort} (API) is in use`);
    process.exit(1);
  }
  
  if (!checkPort(config.p2pPort)) {
    console.log(`❌ Port ${config.p2pPort} (P2P) is in use`);
    process.exit(1);
  }
  
  console.log(`   Port ${config.apiPort} (API): Available ✅`);
  console.log(`   Port ${config.p2pPort} (P2P): Available ✅`);
} catch (error) {
  console.log('   Skipping port check (lsof not available)');
}

// Step 6: Display configuration
console.log('\n6️⃣ Configuration Summary:');
console.log(`   Network: ${config.networkName}`);
console.log(`   Symbol: ${config.symbol}`);
console.log(`   API Port: ${config.apiPort}`);
console.log(`   P2P Port: ${config.p2pPort}`);
console.log(`   Block Reward: ${config.blockReward} ${config.symbol}`);
console.log(`   Burn Rate: ${config.burnPercent}%`);

// Step 7: Start instructions
console.log('\n7️⃣ Deployment Complete!');
console.log('='.repeat(50));
console.log('\n📋 To start AstraNet Mainnet:');
console.log('\n   Option 1: Use safe run script:');
console.log('     ./scripts/safe-run.sh');
console.log('\n   Option 2: Start directly:');
console.log(`     node explorer/server.js`);
console.log('\n📋 After starting, test with:');
console.log(`     curl http://localhost:${config.apiPort}/health`);
console.log(`     curl http://localhost:${config.apiPort}/api/v1/chain/stats`);
console.log('\n🎉 Happy mining! 🚀⛏️');
