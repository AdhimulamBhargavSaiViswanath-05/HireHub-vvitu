#!/bin/bash



# HireHub Docker Deployment Script
# Complete deployment from scratch - demo ready!

set -e

echo "=================================================="
echo "🚀 HireHub - Complete Docker Deployment"
echo "=================================================="
echo ""

# Step 1: Load environment variables
echo "📋 Step 1: Loading environment configuration..."
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
    echo "✅ Loaded .env configuration"
else
    echo "⚠️  .env file not found!"
    echo "📋 Copy .env.example to .env and update with your values:"
    echo "   cp .env.example .env"
    exit 1
fi

# Step 2: Verify MongoDB connection
echo ""
echo "🔍 Step 2: Verifying MongoDB configuration..."
if [ -z "$MONGO_URL" ]; then
    echo "❌ ERROR: MONGO_URL not set in .env file"
    exit 1
fi
echo "✅ MongoDB URL: $MONGO_URL"
echo "✅ Database: $DB_NAME"

# Step 3: Clean up existing containers
echo ""
echo "🧹 Step 3: Cleaning up existing deployment..."
docker compose down 2>/dev/null || true
echo "✅ Stopped and removed old containers"

# Step 4: Remove old images (optional - uncomment to rebuild completely)
echo ""
echo "🗑️  Step 4: Removing old Docker images..."
docker rmi hirehub-backend hirehub-frontend 2>/dev/null || true
echo "✅ Cleaned up old images"

# Step 5: Build Docker images
echo ""
echo "🔨 Step 5: Building Docker images from scratch..."
echo "   → Building backend (FastAPI)..."
docker compose build backend
echo "   → Building frontend (React + Nginx)..."
docker compose build frontend
echo "✅ Docker images built successfully"

# Step 6: Start services
echo ""
echo "🚢 Step 6: Starting containers..."
docker compose up -d
echo "✅ Containers started"

# Step 7: Wait for services to be ready
echo ""
echo "⏳ Step 7: Waiting for services to initialize..."
sleep 5

# Step 8: Check service health
echo ""
echo "🏥 Step 8: Health check..."
if curl -s http://localhost:9020 > /dev/null; then
    echo "✅ Backend API responding on port 9020"
else
    echo "⚠️  Backend not responding yet"
fi

if curl -s http://localhost:9080 > /dev/null; then
    echo "✅ Frontend responding on port 9080"
else
    echo "⚠️  Frontend not responding yet"
fi

# Step 9: Show running containers
echo ""
echo "📦 Step 9: Running containers:"
docker compose ps

# Step 10: Show logs (last few lines)
echo ""
echo "📋 Step 10: Recent backend logs:"
docker compose logs --tail=15 backend

echo ""
echo "=================================================="
echo "✅ DEPLOYMENT COMPLETE!"
echo "=================================================="
echo ""
echo "📍 Local Access:"
echo "   → Frontend: http://localhost:9080"
echo "   → Backend API: http://localhost:9020"
echo ""
echo "🌐 Production Access:"
echo "   → https://hirehub.aihub-vvitu.social"
echo ""
echo "📊 Configuration:"
echo "   → Backend Port: 9020"
echo "   → Frontend Port: 9080"
echo "   → MongoDB: $MONGO_URL"
echo "   → Database: $DB_NAME"
echo ""
echo "📋 Useful commands:"
echo "   → View logs: docker compose logs -f"
echo "   → Stop services: docker compose down"
echo "   → Restart: docker compose restart"
echo ""
echo "=================================================="
echo "   - Rebuild: docker compose up -d --build"
