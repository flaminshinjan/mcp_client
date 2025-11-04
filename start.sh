#!/bin/bash

# Start script for development

echo "🚀 Starting CSV Embeddings MCP Server..."

# Check if .env exists
if [ ! -f .env ]; then
    echo "❌ .env file not found!"
    echo "Please create .env file with required configuration."
    echo "See .env.example for reference."
    exit 1
fi

# Build if needed
if [ ! -d "dist" ]; then
    echo "📦 Building backend..."
    npm run build
fi

if [ ! -d "frontend/.next" ]; then
    echo "📦 Building frontend..."
    npm run frontend:build
fi

# Start services
echo "🔧 Starting backend server..."
npm run dev:http &
BACKEND_PID=$!

# Wait a bit for backend to start
sleep 2

echo "🎨 Starting frontend server..."
npm run frontend:dev &
FRONTEND_PID=$!

echo "✅ Services started!"
echo ""
echo "📊 Backend: http://localhost:3030"
echo "💬 Frontend: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop all services"

# Wait for user interrupt
trap "echo '🛑 Stopping services...'; kill $BACKEND_PID $FRONTEND_PID; exit" INT

# Keep script running
wait

