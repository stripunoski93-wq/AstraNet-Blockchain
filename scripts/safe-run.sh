#!/bin/bash

# ==========================================
# AstraNet Mainnet - Safe Startup Script
# ==========================================

set -e  # Exit on error

echo "=========================================="
echo "🚀 AstraNet Mainnet - Safe Startup"
echo "=========================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_status() {
    echo -e "${BLUE}[*]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[✓]${NC} $1"
}

print_error() {
    echo -e "${RED}[✗]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[!]${NC} $1"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check if node is installed
print_status "Checking Node.js installation..."
if ! command_exists node; then
    print_error "Node.js is not installed"
    print_status "Installing Node.js..."
    
    # Try different installation methods
    if command_exists apt; then
        sudo apt update
        sudo apt install -y nodejs npm
    elif command_exists yum; then
        sudo yum install -y nodejs npm
    elif command_exists brew; then
        brew install node
    else
        print_error "Cannot detect package manager. Please install Node.js manually."
        exit 1
    fi
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2)
REQUIRED_VERSION="18.0.0"
print_status "Checking Node.js version ($NODE_VERSION)..."

if [ "$(printf '%s\n' "$REQUIRED_VERSION" "$NODE_VERSION" | sort -V | head -n1)" != "$REQUIRED_VERSION" ]; then
    print_error "Node.js version must be >= $REQUIRED_VERSION"
    print_error "Current version: $NODE_VERSION"
    exit 1
fi
print_success "Node.js version OK"

# Check if npm is installed
print_status "Checking npm installation..."
if ! command_exists npm; then
    print_error "npm is not installed"
    exit 1
fi
print_success "npm is installed"

# Check project structure
print_status "Checking project structure..."
REQUIRED_DIRS=("blockchain" "explorer" "config" "p2p" "ai" "storage")
for dir in "${REQUIRED_DIRS[@]}"; do
    if [ ! -d "$dir" ]; then
        print_error "Directory '$dir' not found"
        exit 1
    fi
done
print_success "All directories exist"

REQUIRED_FILES=("package.json" "config/network.json" "explorer/server.js")
for file in "${REQUIRED_FILES[@]}"; do
    if [ ! -f "$file" ]; then
        print_error "File '$file' not found"
        exit 1
    fi
done
print_success "All required files exist"

# Install dependencies
print_status "Installing dependencies..."
if [ ! -d "node_modules" ]; then
    npm install
    if [ $? -ne 0 ]; then
        print_error "Failed to install dependencies"
        exit 1
    fi
    print_success "Dependencies installed"
else
    print_success "Dependencies already installed"
fi

# Check port availability
print_status "Checking port availability..."
API_PORT=$(node -e "console.log(require('./config/network.json').apiPort)" 2>/dev/null || echo "3000")
P2P_PORT=$(node -e "console.log(require('./config/network.json').p2pPort)" 2>/dev/null || echo "6001")

check_port() {
    local port=$1
    local type=$2
    
    if command_exists lsof; then
        if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null 2>&1; then
            print_error "Port $port ($type) is already in use"
            return 1
        fi
    elif command_exists netstat; then
        if netstat -tulpn 2>/dev/null | grep -q ":$port "; then
            print_error "Port $port ($type) is already in use"
            return 1
        fi
    else
        print_warning "Cannot check port $port (lsof/netstat not available)"
    fi
    return 0
}

check_port $API_PORT "API" || exit 1
check_port $P2P_PORT "P2P" || exit 1
print_success "Ports $API_PORT (API) and $P2P_PORT (P2P) are available"

# Create data directories
print_status "Creating data directories..."
mkdir -p data/chain data/transactions data/wallets data/nfts data/logs data/backups data/peers
print_success "Data directories created"

# Create backup
print_status "Creating backup..."
BACKUP_DIR="data/backups/$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"
cp -r data/chain data/transactions data/wallets data/nfts data/peers "$BACKUP_DIR" 2>/dev/null || true
print_success "Backup created: $BACKUP_DIR"

# Load or create genesis block
print_status "Initializing blockchain..."
if [ ! -f "data/chain/blockchain.json" ]; then
    print_status "Creating genesis block..."
    node -e "
    const Blockchain = require('./blockchain/blockchain');
    const fs = require('fs');
    const blockchain = new Blockchain();
    fs.writeFileSync('data/chain/blockchain.json', JSON.stringify(blockchain.chain, null, 2));
    console.log('Genesis block created with hash:', blockchain.chain[0].hash);
    " 2>&1 | while read line; do print_status "$line"; done
else
    print_status "Loading existing blockchain..."
    BLOCK_COUNT=$(node -e "
    const fs = require('fs');
    try {
        const chain = JSON.parse(fs.readFileSync('data/chain/blockchain.json'));
        console.log(chain.length);
    } catch(e) {
        console.log('0');
    }
    ")
    print_success "Loaded blockchain with $BLOCK_COUNT blocks"
fi

# Check blockchain validity
print_status "Validating blockchain..."
VALID=$(node -e "
const Blockchain = require('./blockchain/blockchain');
const fs = require('fs');
try {
    const savedChain = JSON.parse(fs.readFileSync('data/chain/blockchain.json'));
    const blockchain = new Blockchain();
    blockchain.chain = savedChain;
    console.log(blockchain.isValid() ? 'true' : 'false');
} catch(e) {
    console.log('false');
}
")

if [ "$VALID" != "true" ]; then
    print_warning "Blockchain is invalid. Restoring from backup..."
    
    # Find latest valid backup
    LATEST_BACKUP=$(ls -d data/backups/*/ 2>/dev/null | sort -r | head -n1)
    if [ -n "$LATEST_BACKUP" ] && [ -d "$LATEST_BACKUP/chain" ]; then
        rm -rf data/chain
        cp -r "$LATEST_BACKUP/chain" data/
        print_success "Restored from backup: $LATEST_BACKUP"
    else
        print_warning "No backup found. Creating new genesis block..."
        node -e "
        const Blockchain = require('./blockchain/blockchain');
        const fs = require('fs');
        const blockchain = new Blockchain();
        fs.writeFileSync('data/chain/blockchain.json', JSON.stringify(blockchain.chain, null, 2));
        console.log('New genesis block created');
        " 2>&1 | while read line; do print_status "$line"; done
    fi
else
    print_success "Blockchain is valid"
fi

# Set environment variables
export NODE_ENV=production
export ASTRA_NETWORK=mainnet
export ASTRA_DATA_DIR=$(pwd)/data

# Display startup information
echo ""
echo "=========================================="
echo "🚀 Starting AstraNet Mainnet"
echo "=========================================="
echo "📊 Network:       $(node -e "console.log(require('./config/network.json').networkName)")"
echo "📛 Symbol:        $(node -e "console.log(require('./config/network.json').symbol)")"
echo "📍 API Endpoint:  http://localhost:$API_PORT"
echo "🔗 P2P Port:      $P2P_PORT"
echo "📁 Data Directory: $(pwd)/data"
echo "📝 Logs:          $(pwd)/data/logs"
echo "💾 Backups:       $(pwd)/data/backups"
echo "=========================================="
echo ""
print_status "Press Ctrl+C to stop the server"
echo ""

# Start the server
node explorer/server.js
