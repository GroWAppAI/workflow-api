#!/bin/bash

# Docker Deployment Script for GetApp Workflows
# This script runs the complete deployment process in Docker

set -e

echo "🐳 GetApp Workflows - Docker Deployment"
echo "======================================"
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Error: Docker is not installed"
    echo "   Please install Docker and try again"
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Error: Docker Compose is not installed"
    echo "   Please install Docker Compose and try again"
    exit 1
fi

echo "✅ Docker environment check passed"
echo "   Docker version: $(docker --version)"
echo "   Docker Compose version: $(docker-compose --version)"
echo ""

# Function to show deployment options
show_options() {
    echo "🚀 Deployment Options:"
    echo "1. Production deployment (API + Database)"
    echo "2. Development deployment (API + Database + Hot reload)"
    echo "3. Testing deployment (Run all tests)"
    echo "4. Documentation deployment (Docs site)"
    echo "5. Complete deployment (All services)"
    echo "6. Custom deployment"
    echo ""
}

# Function to run production deployment
deploy_production() {
    echo "🏭 Starting Production Deployment..."
    echo "=================================="
    
    # Build and start production services
    docker-compose up -d app db
    
    echo "⏳ Waiting for services to start..."
    sleep 10
    
    # Check service health
    echo "🔍 Checking service health..."
    docker-compose ps
    
    echo "✅ Production deployment completed!"
    echo "   API: http://localhost:3000"
    echo "   Database: localhost:5432"
}

# Function to run development deployment
deploy_development() {
    echo "🔧 Starting Development Deployment..."
    echo "==================================="
    
    # Build and start development services
    docker-compose --profile dev up -d app-dev db
    
    echo "⏳ Waiting for services to start..."
    sleep 10
    
    # Check service health
    echo "🔍 Checking service health..."
    docker-compose ps
    
    echo "✅ Development deployment completed!"
    echo "   API: http://localhost:3001"
    echo "   Database: localhost:5432"
    echo "   Hot reload enabled"
}

# Function to run testing deployment
deploy_testing() {
    echo "🧪 Starting Testing Deployment..."
    echo "================================"
    
    # Build and run tests
    docker-compose --profile test up --build app-test
    
    echo "✅ Testing deployment completed!"
    echo "   Check test results above"
}

# Function to run documentation deployment
deploy_documentation() {
    echo "📚 Starting Documentation Deployment..."
    echo "====================================="
    
    # Build and start documentation service
    docker-compose --profile docs up -d docs
    
    echo "⏳ Waiting for documentation to build..."
    sleep 15
    
    # Check service health
    echo "🔍 Checking service health..."
    docker-compose ps
    
    echo "✅ Documentation deployment completed!"
    echo "   Docs: http://localhost:3002"
}

# Function to run complete deployment
deploy_complete() {
    echo "🌟 Starting Complete Deployment..."
    echo "================================="
    
    # Build and start all services
    docker-compose --profile dev --profile docs --profile cache --profile proxy up -d
    
    echo "⏳ Waiting for all services to start..."
    sleep 20
    
    # Check service health
    echo "🔍 Checking service health..."
    docker-compose ps
    
    echo "✅ Complete deployment finished!"
    echo "   API: http://localhost:3000"
    echo "   Dev API: http://localhost:3001"
    echo "   Docs: http://localhost:3002"
    echo "   Database: localhost:5432"
    echo "   Redis: localhost:6379"
    echo "   Nginx: http://localhost:80"
}

# Function to run custom deployment
deploy_custom() {
    echo "🔧 Custom Deployment Options:"
    echo "1. Build only"
    echo "2. Run tests only"
    echo "3. Build documentation only"
    echo "4. Clean and rebuild"
    echo ""
    
    read -p "Select option (1-4): " custom_option
    
    case $custom_option in
        1)
            echo "🔨 Building Docker images..."
            docker-compose build
            echo "✅ Build completed!"
            ;;
        2)
            echo "🧪 Running tests in Docker..."
            docker-compose --profile test up --build app-test
            echo "✅ Tests completed!"
            ;;
        3)
            echo "📚 Building documentation..."
            docker-compose --profile docs up --build docs
            echo "✅ Documentation built!"
            ;;
        4)
            echo "🧹 Cleaning and rebuilding..."
            docker-compose down -v
            docker-compose build --no-cache
            docker-compose up -d
            echo "✅ Clean rebuild completed!"
            ;;
        *)
            echo "❌ Invalid option"
            exit 1
            ;;
    esac
}

# Main deployment logic
echo "🐳 Docker Deployment Options"
echo "==========================="
show_options

read -p "Select deployment option (1-6): " option

case $option in
    1)
        deploy_production
        ;;
    2)
        deploy_development
        ;;
    3)
        deploy_testing
        ;;
    4)
        deploy_documentation
        ;;
    5)
        deploy_complete
        ;;
    6)
        deploy_custom
        ;;
    *)
        echo "❌ Invalid option"
        exit 1
        ;;
esac

echo ""
echo "📊 Deployment Summary:"
echo "======================"
echo "✅ Docker deployment completed successfully!"
echo ""
echo "🔗 Available Services:"
docker-compose ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}"
echo ""
echo "📋 Useful Commands:"
echo "  docker-compose logs app          # View API logs"
echo "  docker-compose logs db           # View database logs"
echo "  docker-compose restart app       # Restart API"
echo "  docker-compose down              # Stop all services"
echo "  docker-compose down -v           # Stop and remove volumes"
echo ""
echo "🎯 Next Steps:"
echo "  1. Test the API endpoints"
echo "  2. Check the documentation"
echo "  3. Run the CLI tool"
echo "  4. Monitor the logs"
echo ""
echo "🚀 Happy Docker Deployment!" 