const Blockchain = require('../blockchain/blockchain');
const Block = require('../blockchain/block');

console.log('🧪 Running Blockchain Tests...\n');

function runTests() {
  let allPassed = true;
  
  // Test 1: Create blockchain
  console.log('Test 1: Creating blockchain...');
  try {
    const blockchain = new Blockchain();
    if (blockchain.chain.length === 1) {
      console.log('✅ Pass: Genesis block created');
    } else {
      console.log('❌ Fail: Genesis block not created');
      allPassed = false;
    }
  } catch (error) {
    console.log('❌ Fail:', error.message);
    allPassed = false;
  }
  
  // Test 2: Validate genesis block
  console.log('\nTest 2: Validating genesis block...');
  try {
    const blockchain = new Blockchain();
    const genesis = blockchain.chain[0];
    
    if (genesis.index === 0 &&
        genesis.previousHash === '0' &&
        genesis.hash === genesis.calculateHash()) {
      console.log('✅ Pass: Genesis block is valid');
    } else {
      console.log('❌ Fail: Genesis block is invalid');
      allPassed = false;
    }
  } catch (error) {
    console.log('❌ Fail:', error.message);
    allPassed = false;
  }
  
  // Test 3: Add transaction
  console.log('\nTest 3: Adding transaction...');
  try {
    const blockchain = new Blockchain();
    const tx = {
      from: 'address1',
      to: 'address2',
      amount: 100,
      timestamp: Date.now()
    };
    
    const added = blockchain.addTransaction(tx);
    if (added && blockchain.mempool.transactions.length === 1) {
      console.log('✅ Pass: Transaction added to mempool');
    } else {
      console.log('❌ Fail: Transaction not added');
      allPassed = false;
    }
  } catch (error) {
    console.log('❌ Fail:', error.message);
    allPassed = false;
  }
  
  // Test 4: Mine block
  console.log('\nTest 4: Mining block...');
  try {
    const blockchain = new Blockchain();
    const block = blockchain.mineBlock('miner1');
    
    if (block && blockchain.chain.length === 2) {
      console.log('✅ Pass: Block mined successfully');
    } else {
      console.log('❌ Fail: Block mining failed');
      allPassed = false;
    }
  } catch (error) {
    console.log('❌ Fail:', error.message);
    allPassed = false;
  }
  
  // Test 5: Validate chain
  console.log('\nTest 5: Validating chain...');
  try {
    const blockchain = new Blockchain();
    blockchain.mineBlock('miner1');
    blockchain.mineBlock('miner2');
    
    if (blockchain.isValid()) {
      console.log('✅ Pass: Chain is valid');
    } else {
      console.log('❌ Fail: Chain is invalid');
      allPassed = false;
    }
  } catch (error) {
    console.log('❌ Fail:', error.message);
    allPassed = false;
  }
  
  // Test 6: Check balance
  console.log('\nTest 6: Checking balance...');
  try {
    const blockchain = new Blockchain();
    
    // Add transaction
    const tx = {
      from: 'address1',
      to: 'address2',
      amount: 100,
      timestamp: Date.now()
    };
    blockchain.addTransaction(tx);
    
    // Mine block
    blockchain.mineBlock('miner1');
    
    const balance = blockchain.getBalance('address2');
    if (balance === 100) {
      console.log('✅ Pass: Balance calculated correctly');
    } else {
      console.log(`❌ Fail: Expected balance 100, got ${balance}`);
      allPassed = false;
    }
  } catch (error) {
    console.log('❌ Fail:', error.message);
    allPassed = false;
  }
  
  // Test 7: Tamper detection
  console.log('\nTest 7: Detecting tampering...');
  try {
    const blockchain = new Blockchain();
    blockchain.mineBlock('miner1');
    
    // Tamper with the chain
    blockchain.chain[1].transactions = [{ fake: 'transaction' }];
    
    if (!blockchain.isValid()) {
      console.log('✅ Pass: Tampering detected');
    } else {
      console.log('❌ Fail: Tampering not detected');
      allPassed = false;
    }
  } catch (error) {
    console.log('❌ Fail:', error.message);
    allPassed = false;
  }
  
  // Summary
  console.log('\n' + '='.repeat(50));
  if (allPassed) {
    console.log('🎉 All tests passed!');
  } else {
    console.log('❌ Some tests failed');
  }
  console.log('='.repeat(50));
}

// Run tests
runTests();

