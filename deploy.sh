#!/bin/bash

# Deploy script for URL Shortener on AWS EC2 Free Tier

echo "Starting deployment..."

# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
sudo apt install -y docker.io
sudo systemctl start docker
sudo systemctl enable docker
sudo usermod -aG docker ubuntu

# Install nginx
sudo apt install -y nginx

# Copy frontend build to nginx
sudo mkdir -p /var/www/html
sudo cp -r frontend/dist/* /var/www/html/

# Copy nginx config
sudo cp nginx.conf /etc/nginx/sites-available/url-shortener
sudo ln -s /etc/nginx/sites-available/url-shortener /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx

# Build and run backend
sudo docker build -t url-shortener .
sudo docker run -d --name url-shortener-app -p 8000:8000 --env-file .env url-shortener

echo "Deployment complete!"
echo "Don't forget to:"
echo "1. Set up RDS MySQL database"
echo "2. Set up ElastiCache Redis"
echo "3. Update .env with actual URLs"
echo "4. Point domain to EC2 instance"
echo "5. Set up SSL with Let's Encrypt"