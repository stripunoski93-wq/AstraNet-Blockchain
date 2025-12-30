const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class NFTGenerator {
  constructor() {
    this.nftStorage = path.join(process.cwd(), 'storage/nfts');
    this.ensureDirectoryExists(this.nftStorage);
    console.log(`NFT Generator initialized`);
    console.log(`Storage: ${this.nftStorage}`);
  }

  ensureDirectoryExists(dir) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`Created directory: ${dir}`);
    }
  }

  generateNFT(prompt, ownerAddress) {
    console.log(`Generating NFT from prompt: "${prompt.substring(0, 50)}${prompt.length > 50 ? '...' : ''}"`);
    console.log(`Owner: ${ownerAddress}`);
    
    const nftId = crypto.randomUUID();
    const timestamp = Date.now();
    const imageHash = this.generateImageHash(prompt);
    
    const nft = {
      id: nftId,
      owner: ownerAddress,
      prompt: prompt,
      imageHash: imageHash,
      metadataHash: this.calculateMetadataHash(prompt, ownerAddress, timestamp),
      createdAt: timestamp,
      lastUpdated: timestamp,
      attributes: this.extractAttributes(prompt),
      rarity: this.calculateRarity(prompt),
      status: 'minted'
    };
    
    this.saveNFTMetadata(nft);
    
    console.log(`NFT generated successfully`);
    console.log(`ID: ${nftId}`);
    console.log(`Rarity: ${nft.rarity}`);
    console.log(`Attributes: ${Object.keys(nft.attributes).join(', ')}`);
    
    return nft;
  }

  generateImageHash(prompt) {
    return crypto
      .createHash('sha256')
      .update(prompt + Date.now())
      .digest('hex')
      .substring(0, 32);
  }

  calculateMetadataHash(prompt, owner, timestamp) {
    return crypto
      .createHash('sha256')
      .update(prompt + owner + timestamp)
      .digest('hex');
  }

  extractAttributes(prompt) {
    const attributes = {};
    const promptLower = prompt.toLowerCase();
    const words = promptLower.split(/\s+/);
    
    const colors = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 
                   'black', 'white', 'gray', 'grey', 'gold', 'silver', 'bronze',
                   'violet', 'indigo', 'cyan', 'magenta', 'teal', 'maroon'];
    
    colors.forEach(color => {
      if (promptLower.includes(color)) {
        attributes.color = color;
      }
    });
    
    const styles = ['abstract', 'realistic', 'realism', 'cartoon', 'anime', 'pixel',
                   'minimal', 'minimalist', 'detailed', 'digital art', 'oil painting',
                   'watercolor', 'sketch', 'vector', '3d', 'photorealistic'];
    
    styles.forEach(style => {
      if (promptLower.includes(style)) {
        attributes.style = style;
      }
    });
    
    const types = ['portrait', 'landscape', 'animal', 'robot', 'fantasy', 'sci-fi',
                  'cyberpunk', 'futuristic', 'space', 'nature', 'city', 'building',
                  'character', 'creature', 'monster', 'dragon', 'sunset', 'sunrise',
                  'mountain', 'forest', 'ocean', 'beach'];
    
    types.forEach(type => {
      if (promptLower.includes(type)) {
        attributes.type = type;
      }
    });
    
    const moods = ['happy', 'joyful', 'dark', 'mysterious', 'mystery', 'bright',
                  'calm', 'peaceful', 'chaotic', 'energetic', 'epic', 'dramatic',
                  'serene', 'melancholy', 'hopeful'];
    
    moods.forEach(mood => {
      if (promptLower.includes(mood)) {
        attributes.mood = mood;
      }
    });
    
    const eras = ['medieval', 'renaissance', 'victorian', 'modern', 'contemporary',
                 'futuristic', 'ancient', 'prehistoric'];
    
    eras.forEach(era => {
      if (promptLower.includes(era)) {
        attributes.era = era;
      }
    });
    
    const uniqueWords = new Set(words).size;
    const totalWords = words.length;
    
    if (uniqueWords > 15) attributes.complexity = 'high';
    else if (uniqueWords > 8) attributes.complexity = 'medium';
    else attributes.complexity = 'low';
    
    if (totalWords > 20) attributes.wordCount = 'very_long';
    else if (totalWords > 10) attributes.wordCount = 'long';
    else if (totalWords > 5) attributes.wordCount = 'medium';
    else attributes.wordCount = 'short';
    
    return attributes;
  }

  calculateRarity(prompt) {
    const words = prompt.toLowerCase().split(/\s+/);
    const uniqueWords = new Set(words).size;
    const totalWords = words.length;
    
    if (totalWords === 0) return 'common';
    
    let rarityScore = 0;
    
    // Base score based on length
    if (totalWords <= 2) {
      rarityScore = 10; // "A cat" should be common
    } else if (totalWords <= 4) {
      rarityScore = 20;
    } else if (totalWords <= 7) {
      rarityScore = 30;
    } else if (totalWords <= 12) {
      rarityScore = 40;
    } else if (totalWords <= 20) {
      rarityScore = 50;
    } else {
      rarityScore = 60;
    }
    
    // Uniqueness bonus
    const uniqueness = (uniqueWords / totalWords) * 30;
    rarityScore += uniqueness;
    
    // Keyword bonuses - only if actually in prompt
    const keywordBonuses = {
      'legendary': 35,
      'mythical': 30,
      'ancient': 25,
      'golden': 20,
      'diamond': 20,
      'crystal': 20,
      'epic': 15,
      'unique': 10,
      'rare': 5
    };
    
    Object.entries(keywordBonuses).forEach(([keyword, points]) => {
      if (prompt.toLowerCase().includes(keyword)) {
        rarityScore += points;
      }
    });
    
    // Style bonus
    if (prompt.toLowerCase().includes('digital art')) rarityScore += 5;
    if (prompt.toLowerCase().includes('oil painting')) rarityScore += 8;
    if (prompt.toLowerCase().includes('watercolor')) rarityScore += 7;
    if (prompt.toLowerCase().includes('hyper-detailed')) rarityScore += 12;
    if (prompt.toLowerCase().includes('masterpiece')) rarityScore += 10;
    
    // Determine final rarity (more strict)
    if (rarityScore >= 90) return 'legendary';
    if (rarityScore >= 75) return 'epic';
    if (rarityScore >= 55) return 'rare';
    if (rarityScore >= 35) return 'uncommon';
    return 'common';
  }

  saveNFTMetadata(nft) {
    const filePath = path.join(this.nftStorage, `${nft.id}.json`);
    try {
      fs.writeFileSync(filePath, JSON.stringify(nft, null, 2));
      console.log(`NFT metadata saved: ${nft.id}.json`);
      return true;
    } catch (error) {
      console.error(`Error saving NFT ${nft.id}:`, error.message);
      return false;
    }
  }

  loadNFT(nftId) {
    const filePath = path.join(this.nftStorage, `${nftId}.json`);
    
    if (fs.existsSync(filePath)) {
      try {
        const data = fs.readFileSync(filePath, 'utf8');
        const nft = JSON.parse(data);
        console.log(`NFT loaded: ${nftId}`);
        return nft;
      } catch (error) {
        console.error(`Error loading NFT ${nftId}:`, error.message);
        return null;
      }
    } else {
      console.log(`NFT not found: ${nftId}`);
      return null;
    }
  }

  transferNFT(nftId, fromAddress, toAddress) {
    console.log(`Transferring NFT ${nftId}`);
    console.log(`From: ${fromAddress}`);
    console.log(`To: ${toAddress}`);
    
    const nft = this.loadNFT(nftId);
    
    if (!nft) {
      console.log(`NFT ${nftId} not found`);
      return false;
    }
    
    if (nft.owner !== fromAddress) {
      console.log(`${fromAddress} is not the owner of NFT ${nftId}`);
      return false;
    }
    
    nft.owner = toAddress;
    nft.lastUpdated = Date.now();
    nft.previousOwners = nft.previousOwners || [];
    nft.previousOwners.push({
      address: fromAddress,
      timestamp: nft.lastUpdated
    });
    
    const saved = this.saveNFTMetadata(nft);
    
    if (saved) {
      console.log(`NFT transferred successfully`);
      return true;
    } else {
      console.log(`Failed to save NFT after transfer`);
      return false;
    }
  }

  listNFTsByOwner(ownerAddress) {
    const nfts = [];
    
    if (!fs.existsSync(this.nftStorage)) {
      console.log(`NFT storage not found: ${this.nftStorage}`);
      return nfts;
    }
    
    const files = fs.readdirSync(this.nftStorage);
    console.log(`Found ${files.length} files in NFT storage`);
    
    files.forEach(file => {
      if (file.endsWith('.json')) {
        const filePath = path.join(this.nftStorage, file);
        try {
          const data = fs.readFileSync(filePath, 'utf8');
          const nft = JSON.parse(data);
          
          if (nft.owner === ownerAddress) {
            nfts.push(nft);
          }
        } catch (error) {
          console.error(`Error reading NFT file ${file}:`, error.message);
        }
      }
    });
    
    console.log(`Found ${nfts.length} NFTs for owner ${ownerAddress}`);
    return nfts;
  }

  getNFTStats() {
    const stats = {
      total: 0,
      byRarity: {},
      byOwner: {},
      recentlyCreated: []
    };
    
    if (!fs.existsSync(this.nftStorage)) {
      console.log(`NFT storage not found: ${this.nftStorage}`);
      return stats;
    }
    
    const files = fs.readdirSync(this.nftStorage);
    console.log(`Scanning ${files.length} NFT files...`);
    
    files.forEach(file => {
      if (file.endsWith('.json')) {
        const filePath = path.join(this.nftStorage, file);
        try {
          const data = fs.readFileSync(filePath, 'utf8');
          const nft = JSON.parse(data);
          
          stats.byRarity[nft.rarity] = (stats.byRarity[nft.rarity] || 0) + 1;
          
          stats.byOwner[nft.owner] = (stats.byOwner[nft.owner] || 0) + 1;
          
          if (Date.now() - nft.createdAt < 7 * 24 * 60 * 60 * 1000) {
            stats.recentlyCreated.push({
              id: nft.id,
              prompt: nft.prompt.substring(0, 50) + (nft.prompt.length > 50 ? '...' : ''),
              rarity: nft.rarity,
              owner: nft.owner,
              createdAt: nft.createdAt,
              date: new Date(nft.createdAt).toISOString().split('T')[0]
            });
          }
          
          stats.total++;
        } catch (error) {
          console.error(`Error reading NFT file ${file}:`, error.message);
        }
      }
    });
    
    stats.recentlyCreated.sort((a, b) => b.createdAt - a.createdAt);
    
    console.log(`NFT stats: ${stats.total} total NFTs`);
    return stats;
  }

  getAllNFTs(limit = 100) {
    const nfts = [];
    
    if (!fs.existsSync(this.nftStorage)) {
      return nfts;
    }
    
    const files = fs.readdirSync(this.nftStorage);
    
    files.slice(0, limit).forEach(file => {
      if (file.endsWith('.json')) {
        const filePath = path.join(this.nftStorage, file);
        try {
          const data = fs.readFileSync(filePath, 'utf8');
          const nft = JSON.parse(data);
          nfts.push(nft);
        } catch (error) {
          console.error(`Error reading NFT file ${file}:`, error.message);
        }
      }
    });
    
    return nfts;
  }
}

module.exports = NFTGenerator;
