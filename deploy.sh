#!/bin/bash
# Deployment script for Sakura Speak (EC2)
set -e

PROJECT_DIR="/home/ec2-user/speech_evaluation"
SERVICE_NAME="sakura"

echo "🚀 Starting deployment..."

cd $PROJECT_DIR

# 1. Update code from GitHub
echo "📥 Pulling latest changes from main branch..."
git fetch origin
git reset --hard origin/main

# 2. Update Virtual Environment & Dependencies
echo "🐍 Updating virtual environment and libraries..."
if [ ! -d "venv" ]; then
    echo "Creating missing venv..."
    python3 -m venv venv
fi

source venv/bin/activate
pip install --upgrade pip

# Install requirements with --no-cache-dir to save disk space
pip install --no-cache-dir -r requirements.txt gunicorn uvicorn[standard] "python-jose[cryptography]" "passlib[bcrypt]" bcrypt

# 3. Restart the Systemd Service
echo "🔄 Restarting $SERVICE_NAME service..."
sudo systemctl daemon-reload
sudo systemctl restart $SERVICE_NAME

echo "✅ Deployment finished successfully!"
