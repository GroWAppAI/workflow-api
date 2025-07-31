# GetApp Workflows

A comprehensive workflow management system with API and CLI tools.

## 🚀 Features

- **Workflow Management**: Create, edit, and execute workflows
- **Authentication**: Secure JWT-based authentication
- **API**: RESTful API with comprehensive endpoints
- **CLI**: Command-line interface for workflow operations
- **Testing**: Complete test suite (Unit, Integration, E2E, Performance)
- **CI/CD**: Automated deployment pipeline

## 🛠️ Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 15+
- Docker (optional)

### Installation

```bash
# Clone the repository
git clone https://github.com/RonnyTzur/workflow-api.git
cd workflow-api

# Install dependencies
npm install

# Setup environment
cp .env.example .env
# Edit .env with your configuration

# Run database migrations
npm run db:migrate

# Start the application
npm run start:dev
```

### Testing

```bash
# Run all tests
npm run test:all

# Run specific test types
npm run test:unit
npm run test:integration
npm run test:e2e
npm run test:performance
```

### Docker

```bash
# Build and run with Docker
docker build -t getapp-workflows .
docker run -p 3000:3000 getapp-workflows
```

## 📚 Documentation

- [API Documentation](https://docs.getapp.workflows.com)
- [CLI Guide](https://docs.getapp.workflows.com/cli)
- [Deployment Guide](https://docs.getapp.workflows.com/deployment)

## 🔧 Development

### Project Structure

```
src/
├── auth/           # Authentication module
├── workflow/       # Workflow management
├── commands/       # CLI commands
├── services/       # Business logic
└── utils/          # Utilities

test/
├── unit/           # Unit tests
├── integration/    # Integration tests
├── e2e/           # End-to-end tests
└── performance/    # Performance tests
```

### Available Scripts

- `npm run build` - Build the application
- `npm run start:dev` - Start in development mode
- `npm run test:all` - Run all tests
- `npm run lint` - Run ESLint
- `npm run db:migrate` - Run database migrations

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.

## 🆕 CI/CD Pipeline

This project includes a comprehensive CI/CD pipeline with:

- ✅ **Automated Testing**: Unit, Integration, E2E, and Performance tests
- ✅ **Security Scanning**: Vulnerability detection and license compliance
- ✅ **Docker Builds**: Multi-architecture container images
- ✅ **Automated Deployment**: Staging and production deployments
- ✅ **Dependency Updates**: Automated security patches and updates

### Pipeline Status

[![CI/CD Pipeline](https://github.com/RonnyTzur/workflow-api/workflows/GetApp%20Workflows%20CI%3ACD/badge.svg)](https://github.com/RonnyTzur/workflow-api/actions)

## 📞 Support

For support and questions:
- Create an issue on GitHub
- Check the documentation
- Contact the development team 