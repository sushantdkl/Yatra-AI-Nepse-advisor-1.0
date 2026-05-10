#!/bin/bash

# NEPSE Smart Advisor - Startup Helper Script
# This script checks for MongoDB and starts both backend and frontend

echo "🚀 NEPSE Smart Advisor - Startup Helper"
echo "========================================\n"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check MongoDB
echo "📦 Checking MongoDB..."
if nc -z localhost 27017 2>/dev/null; then
    echo -e "${GREEN}✅ MongoDB is running on localhost:27017${NC}\n"
else
    echo -e "${YELLOW}⚠️  MongoDB is not running on localhost:27017${NC}"
    echo -e "${YELLOW}   Please start MongoDB first:${NC}\n"
    echo "   On macOS with Homebrew:"
    echo "   $ brew services start mongodb-community"
    echo ""
    echo "   Or run MongoDB in Docker:"
    echo "   $ docker run -d -p 27017:27017 --name mongodb mongo:latest"
    echo ""
    echo "   After starting MongoDB, run this script again."
    exit 1
fi

# Get the directory of this script
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo "📁 Project directory: $PROJECT_DIR\n"

# Start Backend
echo "🔧 Starting Backend Server..."
echo "   Location: $PROJECT_DIR/server"
echo "   Command: npm run dev"
echo ""

cd "$PROJECT_DIR/server"
npm run dev &
BACKEND_PID=$!

# Wait for backend to start
echo "⏳ Waiting for backend to start..."
sleep 5

# Check if backend is running
if kill -0 $BACKEND_PID 2>/dev/null; then
    echo -e "${GREEN}✅ Backend started (PID: $BACKEND_PID)${NC}\n"
else
    echo -e "${RED}❌ Backend failed to start${NC}\n"
    exit 1
fi

# Start Frontend
echo "🎨 Starting Frontend (Vite)..."
echo "   Location: $PROJECT_DIR/client"
echo "   Command: npm run dev"
echo ""

cd "$PROJECT_DIR/client"
npm run dev &
FRONTEND_PID=$!

# Wait for frontend to start
sleep 5

# Check if frontend is running
if kill -0 $FRONTEND_PID 2>/dev/null; then
    echo -e "${GREEN}✅ Frontend started (PID: $FRONTEND_PID)${NC}\n"
else
    echo -e "${RED}❌ Frontend failed to start${NC}\n"
    kill $BACKEND_PID
    exit 1
fi

echo ""
echo "========================================"
echo -e "${GREEN}🎉 Both services are running!${NC}"
echo "========================================\n"

echo "📍 Access Points:"
echo "   • Frontend: http://localhost:5173"
echo "   • Backend:  http://localhost:5001"
echo "   • API:      http://localhost:5001/api"
echo ""

echo "📊 NEPSE Integration:"
echo "   • API Base:       https://nepseapi.surajrimal.dev"
echo "   • Cache TTL:      30 seconds"
echo "   • Poll Interval:  30 seconds"
echo "   • Mock Fallback:  DISABLED (production mode)"
echo ""

echo "🛑 To stop the servers:"
echo "   Kill this process (Ctrl+C) or kill individual processes:"
echo "   • kill $BACKEND_PID  (backend)"
echo "   • kill $FRONTEND_PID (frontend)"
echo ""

# Wait for either process to exit
wait -n
EXIT_STATUS=$?

echo -e "\n${YELLOW}⚠️  One of the services has stopped (exit status: $EXIT_STATUS)${NC}"
echo "Cleaning up..."

kill $BACKEND_PID 2>/dev/null
kill $FRONTEND_PID 2>/dev/null

echo "Done."
