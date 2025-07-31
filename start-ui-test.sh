#!/bin/bash

echo "🎯 Starting UI Test Environment"
echo "==============================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Clean up any existing processes
echo -e "${YELLOW}🧹 Cleaning up existing processes...${NC}"
pkill -f "nest start" 2>/dev/null || true
pkill -f "react-scripts" 2>/dev/null || true
pkill -f "node.*main" 2>/dev/null || true
lsof -ti:3000,3001 | xargs kill -9 2>/dev/null || true
sleep 2

echo -e "${GREEN}✅ Cleanup complete${NC}"
echo ""

# Set environment variables
export N8N_URL="https://n8n.apps.getapp.sh"
export NODE_ENV="development"
export JWT_SECRET="your-secret-key-here"
export POSTGRES_HOST="localhost"
export POSTGRES_PORT="5432"
export POSTGRES_USER="postgres"
export POSTGRES_PASSWORD=""
export POSTGRES_DB="workflow_db"

echo -e "${BLUE}📋 Configuration:${NC}"
echo "Backend API: http://localhost:3000"
echo "Frontend UI: http://localhost:3001" 
echo "n8n URL: $N8N_URL"
echo "Proxy: Enabled in React dev server"
echo ""

# Start backend
echo -e "${YELLOW}🚀 Starting Backend (NestJS on port 3000)...${NC}"
cd /Users/ronnytzur/getapp-workflows
npm run start:dev > /tmp/backend.log 2>&1 &
BACKEND_PID=$!

# Wait for backend to be ready
echo -e "${YELLOW}⏳ Waiting for backend to start...${NC}"
for i in {1..30}; do
    if curl -s http://localhost:3000/api/workflow/health > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Backend is ready!${NC}"
        break
    fi
    if [ $i -eq 30 ]; then
        echo -e "${RED}❌ Backend failed to start${NC}"
        echo "Backend logs:"
        tail -10 /tmp/backend.log
        exit 1
    fi
    sleep 1
done

# Start frontend  
echo -e "${YELLOW}🎨 Starting Frontend (React on port 3001)...${NC}"
cd /Users/ronnytzur/getapp-workflows/test-ui
PORT=3001 npm start > /tmp/frontend.log 2>&1 &
FRONTEND_PID=$!

# Wait for frontend to be ready
echo -e "${YELLOW}⏳ Waiting for frontend to start...${NC}"
for i in {1..60}; do
    if curl -s http://localhost:3001 > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Frontend is ready!${NC}"
        break
    fi
    if [ $i -eq 60 ]; then
        echo -e "${RED}❌ Frontend failed to start${NC}"
        echo "Frontend logs:"
        tail -10 /tmp/frontend.log
        exit 1
    fi
    sleep 1
done

echo ""
echo -e "${GREEN}🎉 UI Test Environment is Ready!${NC}"
echo "=================================="
echo -e "${BLUE}🌐 Frontend:${NC} http://localhost:3001"
echo -e "${BLUE}🔧 Backend:${NC} http://localhost:3000"
echo -e "${BLUE}📋 Health Check:${NC} http://localhost:3000/api/workflow/health"
echo ""
echo -e "${YELLOW}📝 Test Instructions:${NC}"
echo "1. Open http://localhost:3001 in your browser"
echo "2. Go to the 'Health' tab"
echo "3. Click 'Check Health' button"
echo "4. Should show: 'Health check successful!'"
echo ""
echo -e "${BLUE}🔍 Logs:${NC}"
echo "Backend: tail -f /tmp/backend.log"
echo "Frontend: tail -f /tmp/frontend.log"
echo ""
echo "Press Ctrl+C to stop both services"

# Keep script running and handle cleanup on exit
trap 'echo -e "\n${YELLOW}🛑 Stopping services...${NC}"; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit' INT

# Wait for user interrupt
while true; do
    sleep 1
done 