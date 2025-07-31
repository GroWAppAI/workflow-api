# Multi-stage Docker build for GetApp Workflows
FROM node:18-alpine AS base

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production && npm cache clean --force

# Development stage
FROM base AS development

# Install all dependencies including dev dependencies
RUN npm ci

# Copy source code
COPY . .

# Build the application
RUN npm run build && npm run build:cli

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js

# Start development server
CMD ["npm", "run", "start:dev"]

# Production stage
FROM base AS production

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nestjs -u 1001

# Copy built application
COPY --from=development /app/dist ./dist
COPY --from=development /app/dist-cli ./dist-cli

# Copy necessary files
COPY --from=development /app/package*.json ./
COPY --from=development /app/docs ./docs
COPY --from=development /app/scripts ./scripts

# Change ownership
RUN chown -R nestjs:nodejs /app
USER nestjs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js

# Start production server
CMD ["npm", "run", "start"]

# Testing stage
FROM base AS testing

# Install all dependencies including dev dependencies
RUN npm ci

# Copy source code
COPY . .

# Build the application
RUN npm run build && npm run build:cli

# Run tests
RUN npm run test:all

# Documentation stage
FROM node:18-alpine AS documentation

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build documentation
RUN npm run docs:build

# Serve documentation
EXPOSE 3000

CMD ["npm", "run", "docs:serve"] 