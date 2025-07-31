#!/bin/bash

echo "🔧 Starting GetApp Workflows Services"

# Set environment variables
export N8N_URL="https://n8n.apps.getapp.sh"
export REACT_APP_API_URL="http://localhost:3000"

# Kill any existing processes
echo "🧹 Cleaning up existing processes..."
killall node 2>/dev/null || true
lsof -ti:3000,3002 | xargs kill -9 2>/dev/null || true
sleep 2

# Start backend
echo "🚀 Starting Backend Service (port 3000)..."
cd /Users/ronnytzur/getapp-workflows
npm run start:dev &
BACKEND_PID=$!

# Wait for backend to be ready
echo "⏳ Waiting for backend to start..."
for i in {1..30}; do
    if curl -s http://localhost:3000/api/workflow/health > /dev/null 2>&1; then
        echo "✅ Backend is ready!"
        break
    fi
    if [ $i -eq 30 ]; then
        echo "❌ Backend failed to start"
        exit 1
    fi
    sleep 1
done

# Start frontend
echo "🎨 Starting Frontend UI (port 3002)..."
cd /Users/ronnytzur/getapp-workflows/test-ui
npm start &
FRONTEND_PID=$!

# Wait for frontend to be ready
echo "⏳ Waiting for frontend to start..."
for i in {1..30}; do
    if curl -s http://localhost:3002 > /dev/null 2>&1; then
        echo "✅ Frontend is ready!"
        break
    fi
    if [ $i -eq 30 ]; then
        echo "❌ Frontend failed to start"
        exit 1
    fi
    sleep 1
done

echo ""
echo "🎉 Both services are running!"
echo "📊 Backend API: http://localhost:3000"
echo "🖥️  Frontend UI: http://localhost:3002"
echo ""
echo "📋 Service Status:"
curl -s http://localhost:3000/api/workflow/health | jq -r '"Backend: " + .status + " (n8n: " + .n8nUrl + ")"'
echo "Frontend: running"
echo ""
echo "Press Ctrl+C to stop all services..."

# Wait for interrupt
trap "echo '🛑 Stopping services...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT
wait 