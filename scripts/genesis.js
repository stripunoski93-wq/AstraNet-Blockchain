// scripts/genesis.js
const Blockchain = require('../blockchain/blockchain');
const Database = require('../storage/db');
const fs = require('fs');
const path = require('path');

console.log('🏗️ Creating AstraNet Genesis Block...');

// Create new blockchain
const blockchain = new Blockchain();
const db = new Database();

// Save the chain
db.saveChain(blockchain.chain);

console.log('✅ Genesis block created!');
console.log(`📊 Genesis hash: ${blockchain.chain[0].hash}`);
console.log(`📁 Saved to: ${path.join(__dirname, '../data/chain/blockchain.json')}`);

// Display genesis block info
const genesis = blockchain.chain[0];
console.log('\n📜 Genesis Block Details:');
console.log(`   Index: ${genesis.index}`);
console.log(`   Timestamp: ${new Date(genesis.timestamp).toISOString()}`);
console.log(`   Transactions: ${genesis.transactions.length}`);
console.log(`   Hash: ${genesis.hash.substring(0, 32)}...`);
console.log(`   Previous Hash: ${genesis.previousHash}`);

if (genesis.transactions.length > 0) {
  console.log('\n💰 Genesis Transactions:');
  genesis.transactions.forEach((tx, i) => {
    console.log(`   ${i + 1}. ${tx.from} → ${tx.to}: ${tx.amount} ASTR`);
  });
}
