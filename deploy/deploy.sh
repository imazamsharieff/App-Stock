#!/bin/bash

# Deployment Script for Packaging Stock Manager
# Run this script on your VPS after initial setup

set -e

APP_DIR="/var/www/packaging-stock-manager"
REPO_URL="https://github.com/imazamsharieff/App-Stock.git"

echo "🚀 Starting deployment..."

# Navigate to app directory or clone if doesn't exist
if [ -d "$APP_DIR/.git" ]; then
    echo "📥 Pulling latest changes..."
    cd $APP_DIR
    git pull origin main
else
    echo "📥 Cloning repository..."
    git clone $REPO_URL $APP_DIR
    cd $APP_DIR
fi

# Create logs directory
mkdir -p $APP_DIR/logs

# Install dependencies
echo "📦 Installing backend dependencies..."
cd $APP_DIR/backend
npm install --production

echo "📦 Installing frontend dependencies..."
cd $APP_DIR/frontend
npm install

# Build frontend
echo "🏗️ Building frontend..."
npm run build

# Run database migrations
echo "🗄️ Running database migrations..."
cd $APP_DIR/backend
npx prisma generate
npx prisma migrate deploy

# Restart backend with PM2
echo "🔄 Restarting backend..."
cd $APP_DIR
pm2 delete packaging-stock-backend || true
pm2 start ecosystem.config.js
pm2 save
pm2 startup

# Reload Nginx
echo "🔄 Reloading Nginx..."
sudo nginx -t && sudo systemctl reload nginx

echo "✅ Deployment complete!"
echo ""
echo "🌐 Your application should now be running!"
echo "📊 Check PM2 status: pm2 status"
echo "📝 View logs: pm2 logs packaging-stock-backend"
echo "🔍 Monitor: pm2 monit"
