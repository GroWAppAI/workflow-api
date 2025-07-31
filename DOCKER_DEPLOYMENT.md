# Docker Deployment Guide

This guide covers deploying GetApp Workflows using Docker and Docker Compose.

## 🐳 Quick Start

### Prerequisites

- **Docker**: 20.10+ 
- **Docker Compose**: 2.0+
- **Git**: For cloning the repository

### One-Command Docker Deployment

```bash
# Make the Docker deployment script executable
chmod +x scripts/docker-deploy.sh

# Run Docker deployment
./scripts/docker-deploy.sh
```

This will present you with deployment options:
1. **Production deployment** (API + Database)
2. **Development deployment** (API + Database + Hot reload)
3. **Testing deployment** (Run all tests)
4. **Documentation deployment** (Docs site)
5. **Complete deployment** (All services)
6. **Custom deployment**

## 🚀 Deployment Options

### 1. Production Deployment

Deploy the production-ready API with PostgreSQL database:

```bash
# Option 1: Using the script
./scripts/docker-deploy.sh
# Select option 1

# Option 2: Direct Docker Compose
docker-compose up -d app db
```

**Services:**
- API: http://localhost:3000
- Database: localhost:5432

### 2. Development Deployment

Deploy with hot reload for development:

```bash
# Option 1: Using the script
./scripts/docker-deploy.sh
# Select option 2

# Option 2: Direct Docker Compose
docker-compose --profile dev up -d app-dev db
```

**Services:**
- API: http://localhost:3001
- Database: localhost:5432
- Hot reload enabled

### 3. Testing Deployment

Run all tests in Docker:

```bash
# Option 1: Using the script
./scripts/docker-deploy.sh
# Select option 3

# Option 2: Direct Docker Compose
docker-compose --profile test up --build app-test
```

### 4. Documentation Deployment

Deploy the documentation site:

```bash
# Option 1: Using the script
./scripts/docker-deploy.sh
# Select option 4

# Option 2: Direct Docker Compose
docker-compose --profile docs up -d docs
```

**Services:**
- Documentation: http://localhost:3002

### 5. Complete Deployment

Deploy all services including cache and proxy:

```bash
# Option 1: Using the script
./scripts/docker-deploy.sh
# Select option 5

# Option 2: Direct Docker Compose
docker-compose --profile dev --profile docs --profile cache --profile proxy up -d
```

**Services:**
- API: http://localhost:3000
- Dev API: http://localhost:3001
- Documentation: http://localhost:3002
- Database: localhost:5432
- Redis: localhost:6379
- Nginx: http://localhost:80

## 🔧 Manual Docker Commands

### Build Images

```bash
# Build all images
docker-compose build

# Build specific service
docker-compose build app

# Build without cache
docker-compose build --no-cache
```

### Start Services

```bash
# Start all services
docker-compose up -d

# Start specific services
docker-compose up -d app db

# Start with profiles
docker-compose --profile dev --profile docs up -d
```

### Stop Services

```bash
# Stop all services
docker-compose down

# Stop and remove volumes
docker-compose down -v

# Stop specific services
docker-compose stop app
```

### View Logs

```bash
# View all logs
docker-compose logs

# View specific service logs
docker-compose logs app
docker-compose logs db

# Follow logs in real-time
docker-compose logs -f app
```

### Check Status

```bash
# Check service status
docker-compose ps

# Check service health
docker-compose ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}"
```

## 🐳 Docker Images

### Multi-Stage Build

The Dockerfile includes multiple stages:

- **base**: Common dependencies
- **development**: Development environment with hot reload
- **production**: Production-optimized build
- **testing**: Test environment
- **documentation**: Documentation site

### Image Tags

```bash
# Build specific stage
docker build --target production -t getapp-workflows:prod .
docker build --target development -t getapp-workflows:dev .
docker build --target testing -t getapp-workflows:test .
docker build --target documentation -t getapp-workflows:docs .
```

## 🔐 Environment Configuration

### Environment Variables

Create a `.env` file for custom configuration:

```bash
# Database
DATABASE_URL=postgresql://postgres:password@db:5432/getapp_workflows

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production

# Keycloak (optional)
KEYCLOAK_URL=https://keycloak.getapp.sh
KEYCLOAK_REALM=getapp
KEYCLOAK_CLIENT_ID=api

# Application
NODE_ENV=production
PORT=3000
```

### Docker Compose Environment

Environment variables can be set in `docker-compose.yml`:

```yaml
services:
  app:
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://postgres:password@db:5432/getapp_workflows
      - JWT_SECRET=your-secret-key
```

## 🗄️ Database Setup

### PostgreSQL

The deployment includes PostgreSQL 15:

```bash
# Database connection
Host: localhost
Port: 5432
Database: getapp_workflows
Username: postgres
Password: password
```

### Database Initialization

Create `scripts/db/init.sql` for database initialization:

```sql
-- Create databases
CREATE DATABASE getapp_workflows;
CREATE DATABASE getapp_workflows_dev;
CREATE DATABASE getapp_workflows_test;

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

### Database Migrations

```bash
# Run migrations in container
docker-compose exec app npm run db:migrate

# Run seeds in container
docker-compose exec app npm run db:seed
```

## 🔍 Monitoring and Debugging

### Health Checks

All services include health checks:

```bash
# Check API health
curl http://localhost:3000/health

# Check database health
docker-compose exec db pg_isready -U postgres
```

### Logs and Debugging

```bash
# View real-time logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f app

# Execute commands in container
docker-compose exec app sh
docker-compose exec db psql -U postgres
```

### Performance Monitoring

```bash
# Check container resource usage
docker stats

# Check container details
docker-compose exec app top
```

## 🚀 Production Deployment

### Production Configuration

For production deployment:

1. **Update environment variables**:
   ```bash
   # .env.production
   NODE_ENV=production
   DATABASE_URL=postgresql://user:pass@host:5432/db
   JWT_SECRET=your-production-secret
   ```

2. **Use production build**:
   ```bash
   docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
   ```

3. **Set up reverse proxy**:
   ```bash
   docker-compose --profile proxy up -d
   ```

### Security Considerations

1. **Change default passwords**
2. **Use secrets management**
3. **Enable SSL/TLS**
4. **Set up firewall rules**
5. **Regular security updates**

## 🔧 Troubleshooting

### Common Issues

1. **Port conflicts**:
   ```bash
   # Check port usage
   lsof -i :3000
   
   # Change ports in docker-compose.yml
   ports:
     - "3001:3000"
   ```

2. **Database connection issues**:
   ```bash
   # Check database logs
   docker-compose logs db
   
   # Test database connection
   docker-compose exec app npm run db:test
   ```

3. **Build failures**:
   ```bash
   # Clean build
   docker-compose down
   docker system prune -f
   docker-compose build --no-cache
   ```

4. **Memory issues**:
   ```bash
   # Increase Docker memory limit
   # Docker Desktop > Settings > Resources > Memory
   ```

### Debugging Commands

```bash
# Check Docker status
docker info
docker version

# Check container status
docker-compose ps

# Check container logs
docker-compose logs app

# Execute shell in container
docker-compose exec app sh

# Check network connectivity
docker-compose exec app ping db
```

## 📊 Performance Optimization

### Resource Limits

Set resource limits in `docker-compose.yml`:

```yaml
services:
  app:
    deploy:
      resources:
        limits:
          cpus: '1.0'
          memory: 1G
        reservations:
          cpus: '0.5'
          memory: 512M
```

### Caching

Enable Redis for caching:

```bash
# Start with cache
docker-compose --profile cache up -d
```

### Load Balancing

Use Nginx for load balancing:

```bash
# Start with proxy
docker-compose --profile proxy up -d
```

## 🔄 CI/CD Integration

### GitHub Actions

Create `.github/workflows/docker-deploy.yml`:

```yaml
name: Docker Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Build and deploy
        run: |
          docker-compose build
          docker-compose up -d
```

### Automated Testing

```yaml
name: Docker Test

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Run tests in Docker
        run: docker-compose --profile test up --build app-test
```

## 📚 Additional Resources

- **Docker Documentation**: https://docs.docker.com/
- **Docker Compose Documentation**: https://docs.docker.com/compose/
- **NestJS Docker Guide**: https://docs.nestjs.com/deployment
- **PostgreSQL Docker**: https://hub.docker.com/_/postgres

---

**Happy Docker Deployment! 🐳** 