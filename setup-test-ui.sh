#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Setting up NestJS API Test UI...${NC}"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${YELLOW}⚠️  Node.js is not installed. Please install Node.js (v16 or later) first.${NC}"
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo -e "${YELLOW}⚠️  npm is not installed. Please install npm first.${NC}"
    exit 1
fi

# Navigate to test-ui directory
cd test-ui

# Install dependencies
echo -e "${BLUE}📦 Installing dependencies...${NC}"
npm install

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Dependencies installed successfully!${NC}"
else
    echo -e "${YELLOW}❌ Failed to install dependencies${NC}"
    exit 1
fi

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo -e "${BLUE}⚙️  Creating .env file...${NC}"
    cat > .env << EOL
# API Configuration
REACT_APP_API_URL=http://localhost:3000

# Development Configuration
PORT=3001
EOL
    echo -e "${GREEN}✅ .env file created${NC}"
fi

echo -e "${GREEN}🎉 Setup complete!${NC}"
echo -e "${BLUE}📋 Next steps:${NC}"
echo -e "   1. Make sure your NestJS API is running on http://localhost:3000"
echo -e "   2. Start the test UI with: ${YELLOW}npm start${NC}"
echo -e "   3. Open your browser to: ${YELLOW}http://localhost:3001${NC}"
echo -e ""
echo -e "${BLUE}🔧 Available commands:${NC}"
echo -e "   ${YELLOW}npm start${NC}     - Start development server"
echo -e "   ${YELLOW}npm run build${NC} - Build for production"
echo -e "   ${YELLOW}npm test${NC}      - Run tests"
echo -e ""
echo -e "${BLUE}📖 For more information, see test-ui/README.md${NC}" 