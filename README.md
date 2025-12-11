# PREDIXT - Sports Prediction Market Platform

**Version 1.0 MVP** | December 2025

A next-generation sports prediction market platform that combines proven prediction market mechanics with the global sports betting industry. Trade outcome shares with dynamic pricing, AI-powered analytics, and complete transparency.

## 🎯 Overview

PREDIXT is a peer-to-peer prediction exchange where users trade shares representing outcomes of sporting events. Unlike traditional sportsbooks with fixed odds, PREDIXT operates as a true prediction market where prices reflect aggregated market sentiment and adjust in real-time.

### Key Features

- **True Prediction Markets**: Share-based trading with prices representing probabilities ($0.01 - $0.99)
- **Order Book Trading**: Central Limit Order Book (CLOB) with limit and market orders
- **Real-Time Updates**: WebSocket-powered live price feeds and position tracking
- **Zero House Edge**: Revenue from trading fees, not betting against users
- **Complete Transparency**: All trades and positions visible
- **Social Features**: Public profiles, leaderboards, and track records

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 14+
- Git

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/predixt.git
cd predixt

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Set up database
npm run db:setup

# Start development servers
npm run dev
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:4000
- WebSocket: ws://localhost:4000

### Quick Test

```bash
# Run tests
npm test

# Seed sample data
npm run seed

# Build for production
npm run build
```

## 📁 Project Structure

```
predixt/
├── backend/               # Node.js/Express API server
│   ├── src/
│   │   ├── api/          # REST API routes
│   │   ├── models/       # Database models
│   │   ├── services/     # Business logic
│   │   ├── trading/      # Order book & matching engine
│   │   ├── websocket/    # Real-time updates
│   │   └── server.ts     # Application entry point
│   └── package.json
├── frontend/             # React/Next.js web application
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/        # Next.js pages
│   │   ├── hooks/        # Custom React hooks
│   │   ├── services/     # API client services
│   │   └── styles/       # CSS/styling
│   └── package.json
├── shared/               # Shared types and utilities
│   └── types/           # TypeScript interfaces
├── database/            # Database migrations and seeds
│   ├── migrations/
│   └── seeds/
├── docs/                # Additional documentation
│   └── ARCHITECTURE.md
└── package.json         # Root package.json
```

## 🏗️ Architecture

### Technology Stack

**Backend:**
- **Runtime**: Node.js 18+ with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with pg library
- **Real-time**: WebSocket (ws library)
- **Authentication**: JWT with bcrypt
- **Validation**: Zod

**Frontend:**
- **Framework**: Next.js 14 (React 18)
- **State Management**: React Context + Hooks
- **Styling**: Tailwind CSS
- **Real-time**: WebSocket client
- **Charts**: Recharts
- **HTTP Client**: Axios

**Infrastructure:**
- **Development**: Docker Compose (optional)
- **Testing**: Jest + React Testing Library
- **Linting**: ESLint + Prettier

### Core Components

1. **Trading Engine**: In-memory order book with price-time priority matching
2. **Market Manager**: Creates and resolves markets with clear criteria
3. **User Service**: Authentication, profiles, and wallet management
4. **Position Tracker**: Real-time P&L calculation and portfolio management
5. **WebSocket Server**: Live market data and trade notifications

See [ARCHITECTURE.md](./docs/ARCHITECTURE.md) for detailed technical documentation.

## 💡 How It Works

### 1. Market Creation
Markets are created for sporting events with binary or multi-outcome possibilities:
- **Binary**: Team A wins vs Team B wins
- **Multi-outcome**: Tournament winner (multiple teams)

### 2. Share Trading
Users trade outcome shares via an order book:
- **Buy shares**: Bet the outcome will occur (price = implied probability)
- **Sell shares**: Bet the outcome won't occur
- **Limit orders**: Specify your price
- **Market orders**: Execute immediately at best available price

### 3. Price Discovery
Market prices reflect aggregated beliefs:
- Share prices range from $0.01 to $0.99
- Price = market's implied probability (e.g., $0.65 = 65% probability)
- Prices adjust in real-time as trades occur

### 4. Settlement
When events conclude:
- Winning shares pay out $1.00
- Losing shares become worthless
- Funds immediately credited to user accounts

## 📊 API Documentation

### Authentication

```bash
# Register new user
POST /api/auth/register
{
  "username": "trader123",
  "email": "trader@example.com",
  "password": "securepassword"
}

# Login
POST /api/auth/login
{
  "email": "trader@example.com",
  "password": "securepassword"
}
```

### Markets

```bash
# Get all active markets
GET /api/markets

# Get specific market
GET /api/markets/:marketId

# Get market order book
GET /api/markets/:marketId/orderbook
```

### Trading

```bash
# Place order (requires authentication)
POST /api/orders
Authorization: Bearer <token>
{
  "marketId": "uuid",
  "outcomeId": "uuid",
  "side": "BUY",
  "orderType": "LIMIT",
  "price": 0.65,
  "quantity": 100
}

# Cancel order
DELETE /api/orders/:orderId

# Get my positions
GET /api/positions
```

### User

```bash
# Get profile
GET /api/users/me

# Get balance
GET /api/users/me/balance

# Deposit funds
POST /api/users/me/deposit
{
  "amount": 1000
}
```

## 🎮 Usage Examples

### Place a Trade

```typescript
// Buy 100 shares of "Lakers Win" at $0.65 each
const order = {
  marketId: "lakers-vs-warriors-2024-12-15",
  outcomeId: "lakers-win",
  side: "BUY",
  orderType: "LIMIT",
  price: 0.65,
  quantity: 100
};

const response = await fetch('/api/orders', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(order)
});
```

### Subscribe to Live Updates

```typescript
const ws = new WebSocket('ws://localhost:4000');

// Subscribe to market updates
ws.send(JSON.stringify({
  type: 'subscribe',
  channel: 'market',
  marketId: 'lakers-vs-warriors-2024-12-15'
}));

// Receive updates
ws.onmessage = (event) => {
  const update = JSON.parse(event.data);
  console.log('Price update:', update);
};
```

## 🔒 Security Features

- **Password Hashing**: bcrypt with salt rounds
- **JWT Authentication**: Secure token-based auth
- **Input Validation**: Zod schema validation on all endpoints
- **SQL Injection Prevention**: Parameterized queries
- **Rate Limiting**: API request throttling (production)
- **CORS**: Configurable cross-origin policies

## 🧪 Testing

```bash
# Run all tests
npm test

# Run backend tests
npm run test:backend

# Run frontend tests
npm run test:frontend

# Run with coverage
npm run test:coverage

# E2E tests
npm run test:e2e
```

## 🚢 Deployment

### Environment Variables

```env
# Backend
PORT=4000
DATABASE_URL=postgresql://user:password@localhost:5432/predixt
JWT_SECRET=your-secret-key-change-in-production
NODE_ENV=production

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_WS_URL=ws://localhost:4000
```

### Production Build

```bash
# Build all packages
npm run build

# Start production server
npm start
```

### Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 📈 Roadmap

### MVP (Current)
- ✅ Core order book trading engine
- ✅ User authentication and wallets
- ✅ Basic market creation and resolution
- ✅ Real-time WebSocket updates
- ✅ Trading interface with order book visualization

### Phase 2 (Q1 2026)
- [ ] AI-powered probability models
- [ ] Social trading features (follow, copy)
- [ ] Mobile-responsive PWA
- [ ] Advanced order types (stop-loss, take-profit)
- [ ] Portfolio analytics dashboard

### Phase 3 (Q2 2026)
- [ ] Live/in-play trading
- [ ] Multi-market parlays
- [ ] Gamification (achievements, leaderboards)
- [ ] API marketplace
- [ ] Native mobile apps (iOS/Android)

### Future
- [ ] Blockchain settlement layer
- [ ] Institutional API tier
- [ ] International expansion
- [ ] Rust trading engine rewrite

## 🤝 Contributing

We welcome contributions! Please see [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see [LICENSE](./LICENSE) file for details.

## 🔗 Links

- **Documentation**: [docs/](./docs/)
- **Architecture**: [ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- **Business Plan**: [PREDIXT_Business_Plan.txt](./PREDIXT_Business_Plan%20(1).txt)
- **Website**: https://predixt.com (coming soon)
- **Support**: support@predixt.com

## ⚠️ Disclaimer

This is an MVP (Minimum Viable Product) intended for development and demonstration purposes. Before launching in production:

1. **Regulatory Compliance**: Obtain necessary gaming licenses and legal approval
2. **Security Audit**: Complete third-party security assessment
3. **Financial Infrastructure**: Implement proper banking and payment processing
4. **Responsible Gaming**: Add problem gambling prevention tools
5. **KYC/AML**: Integrate identity verification and transaction monitoring

Sports betting and prediction markets are heavily regulated. Consult legal counsel before operation.

## 📞 Contact

For questions, partnerships, or investment inquiries:

- **Email**: hello@predixt.com
- **Twitter**: @predixt
- **Discord**: [Join our community](https://discord.gg/predixt)

---

**Built with ❤️ by the PREDIXT team** | Making sports prediction smarter, fairer, and more transparent.

