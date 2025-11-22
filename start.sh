#!/bin/bash

echo "🚀 Starting Browser Farm System..."
echo ""

# Check if Docker is running
if ! docker ps >/dev/null 2>&1; then
    echo "❌ Error: Docker is not running. Please start Docker first."
    exit 1
fi

# Check if Docker image exists
if ! docker images | grep -q "neko-custom"; then
    echo "⚠️  Docker image 'neko-custom:latest' not found."
    echo "📦 Building Docker image (this may take a few minutes)..."
    cd docker && docker build -t neko-custom:latest . || {
        echo "❌ Failed to build Docker image"
        exit 1
    }
    cd ..
    echo "✅ Docker image built successfully!"
fi

# Create data directories
mkdir -p data/db data/profiles
chmod -R 777 data/profiles

# Start backend
echo ""
echo "🔧 Starting backend server on port 7001..."
cd server
if [ ! -d "node_modules" ]; then
    echo "📦 Installing backend dependencies..."
    npm install
fi

# Start server in background
node index.js > ../server.log 2>&1 &
SERVER_PID=$!
echo "✅ Backend started (PID: $SERVER_PID)"

# Wait for server to be ready
echo "⏳ Waiting for backend to be ready..."
sleep 3

# Check if server is running
if ! ps -p $SERVER_PID > /dev/null; then
    echo "❌ Backend failed to start. Check server.log for details."
    exit 1
fi

echo ""
echo "═══════════════════════════════════════════════════"
echo "✅ Browser Farm is running!"
echo "═══════════════════════════════════════════════════"
echo ""
echo "🌐 API Server: http://localhost:7001"
echo "📊 Frontend Dev: Run 'cd client && npm run dev'"
echo "📁 Logs: server.log"
echo ""
echo "To stop the server:"
echo "  kill $SERVER_PID"
echo ""
echo "Press Ctrl+C to stop..."
echo "═══════════════════════════════════════════════════"

# Keep script running
wait $SERVER_PID
