#!/bin/bash

# Packaging Stock Manager - VPS Setup Script
# For Ubuntu 22.04 LTS on Hostinger VPS

set -e

echo "🚀 Starting VPS Setup for Packaging Stock Manager..."

# Update system
echo "📦 Updating system packages..."
sudo apt update && sudo apt upgrade -y

# Install Node.js 20.x
echo "📦 Installing Node.js 20.x..."
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL
echo "📦 Installing PostgreSQL..."
sudo apt install -y postgresql postgresql-contrib

# Install Nginx
echo "📦 Installing Nginx..."
sudo apt install -y nginx

# Install PM2 globally
echo "📦 Installing PM2..."
sudo npm install -g pm2

# Install Git
echo "📦 Installing Git..."
sudo apt install -y git

# Create application directory
echo "📁 Creating application directory..."
sudo mkdir -p /var/www/packaging-stock-manager
sudo chown -R $USER:$USER /var/www/packaging-stock-manager

# Configure PostgreSQL
echo "🗄️ Configuring PostgreSQL..."
sudo -u postgres psql -c "CREATE DATABASE packaging_stock_manager;" || echo "Database already exists"
sudo -u postgres psql -c "CREATE USER packaginguser WITH PASSWORD 'your_secure_password_here';" || echo "User already exists"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE packaging_stock_manager TO packaginguser;"
sudo -u postgres psql -c "ALTER DATABASE packaging_stock_manager OWNER TO packaginguser;"

# Configure firewall
echo "🔥 Configuring firewall..."
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable

# Enable services
echo "⚙️ Enabling services..."
sudo systemctl enable nginx
sudo systemctl enable postgresql
sudo systemctl start nginx
sudo systemctl start postgresql

echo "✅ Server setup complete!"
echo ""
echo "Next steps:"
echo "1. Update PostgreSQL password in the script"
echo "2. Clone your repository to /var/www/packaging-stock-manager"
echo "3. Configure environment variables"
echo "4. Run the deployment script"
