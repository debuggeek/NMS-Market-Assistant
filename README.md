# No Man's Sky Market Assistant 🚀

A comprehensive web application for No Man's Sky players to track market prices, analyze trading opportunities, and optimize trade routes across the galaxy.

## 🌟 Features

- **Price Tracking**: Record and monitor buy/sell prices across systems
- **Trade Route Optimization**: Find the most profitable trading paths
- **Market Analysis**: Identify trends and trading opportunities  
- **System Database**: Track economy types, coordinates, and market data
- **Offline Support**: PWA with offline-first functionality
- **Mobile Responsive**: Touch-optimized interface for all devices

## 🛠 Technology Stack

- **Frontend**: React 18 + TypeScript + Tailwind CSS
- **Backend**: Node.js + Express + TypeScript
- **Database**: SQLite + Drizzle ORM
- **Build Tool**: Vite
- **Testing**: Vitest + Testing Library
- **PWA**: Service Worker + Offline Support

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ (LTS recommended)
- npm 9+

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd nomansky-market-assistant

# Install dependencies
npm install

# Set up environment
cp .env.example .env

# Initialize database
npm run db:reset

# Start development servers
npm run full-stack:dev
```

The application will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001

### Individual Commands

```bash
# Frontend only (React + Vite)
npm run dev

# Backend only (Express server)
npm run server:dev

# Database operations
npm run db:migrate     # Run database migrations
npm run db:seed       # Seed with sample data
npm run db:reset      # Reset and seed database

# Code quality
npm run lint          # Run ESLint
npm run format        # Format with Prettier
npm run typecheck     # TypeScript type checking
npm test             # Run test suite
npm run test:coverage # Test coverage report

# Production builds
npm run build         # Build frontend
npm run server:build  # Build backend
```

## 📁 Project Structure

```
nomansky-market-assistant/
├── src/
│   ├── client/           # React frontend application
│   ├── server/           # Express API server
│   ├── shared/           # Shared types and utilities
│   ├── components/       # React components
│   ├── hooks/           # Custom React hooks
│   ├── lib/             # Utility libraries
│   ├── types/           # TypeScript type definitions
│   ├── utils/           # Helper functions
│   ├── api/             # API client functions
│   └── store/           # State management (Zustand)
├── tests/               # Comprehensive test suite
│   ├── unit/           # Unit tests
│   ├── integration/    # Integration tests
│   ├── e2e/           # End-to-end tests
│   └── fixtures/      # Test data
├── data/               # SQLite database files
├── public/             # Static assets
└── docs/              # Documentation
```

## 🗄️ Database Schema

### Core Tables
- **Items**: Game items with pricing data
- **Systems**: Star systems with economy information
- **Prices**: Historical price data with timestamps

### Key Features
- Foreign key constraints for data integrity
- Indexes optimized for trading queries
- Migration system for schema updates

## 🧪 Testing

The project includes comprehensive testing at multiple levels:

```bash
# Run all tests
npm test

# Run specific test suites
npm test -- --reporter=verbose
npm test -- unit/
npm test -- integration/
npm test -- e2e/

# Test with UI
npm run test:ui

# Coverage report
npm run test:coverage
```

**Test Coverage Goals**:
- Unit Tests: 90%+ coverage
- Integration Tests: All API endpoints
- E2E Tests: Complete user workflows

## 🔧 Development

### Code Quality Standards
- **TypeScript**: Strict mode enabled
- **ESLint**: Comprehensive rule set
- **Prettier**: Consistent formatting  
- **Husky**: Pre-commit hooks
- **Conventional Commits**: Standardized commit messages

### Environment Variables

```bash
# Core Configuration
NODE_ENV=development
PORT=3001
DATABASE_URL=./data/nms-market.db

# API Configuration
API_BASE_URL=http://localhost:3001/api
CORS_ORIGIN=http://localhost:3000

# Security
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## 📱 Progressive Web App (PWA)

- **Offline First**: Core features work without internet
- **Installable**: Add to home screen on mobile/desktop
- **Fast Loading**: Aggressive caching strategies
- **Background Sync**: Price updates when connectivity returns

## 🚀 Deployment

### Development
```bash
npm run build
npm run server:build
npm run server:start
```

### Production
The application is designed for easy deployment to:
- **Static Hosting**: Vercel, Netlify (frontend)
- **Server Hosting**: Railway, Fly.io, DigitalOcean (backend)
- **Database**: SQLite file with backup strategies

## 📊 Performance Targets

- **Initial Load**: <3 seconds
- **API Response**: <200ms average
- **Database Queries**: <50ms for common operations
- **Mobile Performance**: 60fps interactions
- **Offline Functionality**: Core features available

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Follow code quality standards
4. Write/update tests
5. Commit changes (`git commit -m 'Add amazing feature'`)
6. Push to branch (`git push origin feature/amazing-feature`)
7. Open a Pull Request

### Development Workflow
1. Run `npm run lint` and `npm run format` before committing
2. Ensure all tests pass with `npm test`
3. Update documentation for new features
4. Follow semantic versioning for releases

## 📋 Roadmap

### Phase 1: Core Features ✅
- [x] Technology stack selection
- [x] Project setup and configuration
- [ ] Database schema and models
- [ ] Basic API endpoints
- [ ] Frontend components

### Phase 2: Trading Features
- [ ] Price tracking interface
- [ ] Trade route optimization
- [ ] Market analysis tools
- [ ] Data import/export

### Phase 3: Advanced Features
- [ ] Real-time price updates
- [ ] Community features
- [ ] Mobile app (React Native)
- [ ] External API integrations

## 📚 Documentation

- [Market Mechanics Research](./MARKET_MECHANICS_RESEARCH.md)
- [Technology Stack Selection](./TECH_STACK_SELECTION.md)
- [Development Tasks](./TASKS.md)
- [API Documentation](./docs/api.md) (Coming Soon)
- [Deployment Guide](./docs/deployment.md) (Coming Soon)

## 🐛 Issues & Support

- **Bug Reports**: Use GitHub Issues with bug template
- **Feature Requests**: Use GitHub Issues with feature template  
- **General Questions**: Check documentation first

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- No Man's Sky community for game mechanics documentation
- Hello Games for creating an amazing universe to explore
- Open source contributors and maintainers

---

**Built with ❤️ for the No Man's Sky trading community**