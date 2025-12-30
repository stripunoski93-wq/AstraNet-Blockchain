class Difficulty {
  static adjust(chain, targetBlockTime = 10000) {
    if (chain.length < 10) {
      return 4; // Default difficulty for early blocks
    }
    
    const lastBlocks = chain.slice(-10);
    const timeDiff = lastBlocks[9].timestamp - lastBlocks[0].timestamp;
    const averageTime = timeDiff / 9;
    
    const currentDifficulty = chain[chain.length - 1].difficulty || 4;
    let newDifficulty = currentDifficulty;
    
    console.log(`📊 Difficulty adjustment:`);
    console.log(`   Average block time: ${averageTime}ms`);
    console.log(`   Target: ${targetBlockTime}ms`);
    console.log(`   Current difficulty: ${currentDifficulty}`);
    
    // Adjust difficulty based on average block time
    if (averageTime < targetBlockTime * 0.9) {
      // Blocks are coming too fast, increase difficulty
      newDifficulty += 1;
      console.log(`   ⬆️ Increasing difficulty to ${newDifficulty}`);
    } else if (averageTime > targetBlockTime * 1.1) {
      // Blocks are coming too slow, decrease difficulty
      newDifficulty = Math.max(1, newDifficulty - 1);
      console.log(`   ⬇️ Decreasing difficulty to ${newDifficulty}`);
    } else {
      console.log(`   ➡️ Keeping difficulty at ${newDifficulty}`);
    }
    
    return newDifficulty;
  }

  static calculateHashRate(difficulty, blockTime) {
    // Simplified hash rate calculation
    const target = Math.pow(2, 256 - difficulty * 4);
    const hashRate = target / blockTime;
    return {
      hashesPerSecond: hashRate,
      MHs: hashRate / 1000000,
      GHs: hashRate / 1000000000
    };
  }
}

module.exports = Difficulty;

