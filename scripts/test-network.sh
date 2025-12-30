#!/bin/bash

# AstraNet Test Network Script
# Tests the basic functionality of the network

echo "🧪 AstraNet Network Test"
echo "========================"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Configuration
API_PORT=$(node -e "console.log(require('./config/network.json').apiPort)" 2>/dev/null || echo "3000")
API_URL="http://localhost:$API_PORT"

test_endpoint() {
    local endpoint=$1
    local name=$2
    
    echo -n "Testing $name... "
    
    if curl -s -f "$API_URL$endpoint" > /dev/null; then
        echo -e "${GREEN}OK${NC}"
        return 0
    else
        echo -e "${RED}FAILED${NC}"
        return 1
    fi
}

test_post() {
    local endpoint=$1
    local data=$2
    local name=$3
    
    echo -n "Testing $name... "
    
    if curl -s -f -X POST -H "Content-Type: application/json" -d "$data" "$API_URL$endpoint" > /dev/null; then
        echo -e "${GREEN}OK${NC}"
        return 0
    else
        echo -e "${RED}FAILED${NC}"
        return 1
    fi
}

# Check if server is running
echo -n "Checking if server is running... "
if curl -s -f "$API_URL/health" > /dev/null; then
    echo -e "${GREEN}OK${NC}"
else
    echo -e "${RED}Server not running${NC}"
    echo "Start the server first: ./scripts/safe-run.sh"
    exit 1
fi

echo ""
echo "Testing API endpoints:"
echo "----------------------"

# Test basic endpoints
test_endpoint "/health" "Health Check"
test_endpoint "/api/v1/chain" "Get Blockchain"
test_endpoint "/api/v1/chain/stats" "Chain Stats"
test_endpoint "/api/v1/chain/validate" "Chain Validation"

# Test mining
test_post "/api/v1/mine" '{"miner":"test_miner_1"}' "Mine Block"

# Test transaction
test_post "/api/v1/transaction/create" '{"from":"address1","to":"address2","amount":100}' "Create Transaction"

# Test NFT minting
test_post "/api/v1/nft/mint" '{"prompt":"test NFT","owner":"test_owner"}' "Mint NFT"

echo ""
echo "Testing advanced features:"
echo "--------------------------"

# Test getting specific block
test_endpoint "/api/v1/block/0" "Get Genesis Block"

# Test balance check
test_endpoint "/api/v1/address/test_miner_1/balance" "Check Balance"

# Test network stats
test_endpoint "/api/v1/network/stats" "Network Stats"

# Test database stats
test_endpoint "/api/v1/database/stats" "Database Stats"

echo ""
echo "🎉 Test completed!"
echo ""
echo "For more detailed testing, run:"
echo "  npm test"
echo ""
echo "To monitor the network:"
echo "  node scripts/monitor.js"
