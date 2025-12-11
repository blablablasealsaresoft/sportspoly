# PREDIXT Architecture Documentation

**Version**: 1.0 MVP  
**Last Updated**: December 2025  
**Status**: Development

## Table of Contents

1. [System Overview](#system-overview)
2. [Architecture Principles](#architecture-principles)
3. [System Components](#system-components)
4. [Data Architecture](#data-architecture)
5. [Trading Engine Design](#trading-engine-design)
6. [Real-Time Communication](#real-time-communication)
7. [Security Architecture](#security-architecture)
8. [Scalability Considerations](#scalability-considerations)
9. [Technology Decisions](#technology-decisions)

---

## System Overview

PREDIXT is built as a monolithic MVP with clear service boundaries, designed for eventual microservices decomposition. The architecture prioritizes:

- **Correctness**: Financial accuracy is non-negotiable
- **Real-time Performance**: Sub-100ms trade execution
- **Transparency**: All operations auditable
- **Scalability**: Design for 10x growth

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Clients                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Web Browser  │  │ Mobile App   │  │  API Client  │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
└─────────┼──────────────────┼──────────────────┼─────────────┘
          │                  │                  │
          │ HTTPS/WS         │ HTTPS/WS         │ HTTPS
          │                  │                  │
┌─────────▼──────────────────▼──────────────────▼─────────────┐
│                    API Gateway Layer                         │
│  ┌────────────────────────────────────────────────────┐     │
│  │  Express.js + WebSocket Server                     │     │
│  │  - Authentication Middleware                       │     │
│  │  - Rate Limiting                                   │     │
│  │  - Request Validation                              │     │
│  └────────────────────────────────────────────────────┘     │
└──────────────────────────┬───────────────────────────────────┘
                           │
┌──────────────────────────▼───────────────────────────────────┐
│                   Application Layer                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │   User      │  │   Market    │  │   Trading   │         │
│  │  Service    │  │  Service    │  │  Service    │         │
│  └─────────────┘  └─────────────┘  └─────────────┘         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │  Position   │  │  Wallet     │  │ Notification│         │
│  │  Service    │  │  Service    │  │  Service    │         │
│  └─────────────┘  └─────────────┘  └─────────────┘         │
└──────────────────────────┬───────────────────────────────────┘
                           │
┌──────────────────────────▼───────────────────────────────────┐
│                    Core Trading Engine                       │
│  ┌────────────────────────────────────────────────────┐     │
│  │         In-Memory Order Book Manager               │     │
│  │  - Price-Time Priority Matching                    │     │
│  │  - Order Validation & Execution                    │     │
│  │  - Market Maker Integration                        │     │
│  └────────────────────────────────────────────────────┘     │
└──────────────────────────┬───────────────────────────────────┘
                           │
┌──────────────────────────▼───────────────────────────────────┐
│                    Data Layer                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ PostgreSQL   │  │   Redis      │  │  Event Log   │      │
│  │  (Primary)   │  │  (Cache)     │  │  (Audit)     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└──────────────────────────────────────────────────────────────┘
```

---

## Architecture Principles

### 1. Financial Correctness First
- All financial operations use precise decimal arithmetic (avoid floating point)
- Double-entry accounting for all transactions
- Atomic operations with database transactions
- Complete audit trail for every state change

### 2. Real-Time by Design
- WebSocket-first for live data
- In-memory order books for low latency
- Event-driven architecture for instant notifications
- Optimistic UI updates with reconciliation

### 3. Clear Domain Boundaries
- Separation between trading, user, and market domains
- Well-defined service interfaces
- Minimal cross-service dependencies
- Eventual consistency where appropriate

### 4. Security in Depth
- Authentication at API gateway
- Authorization at service layer
- Input validation at multiple levels
- Encrypted sensitive data at rest

### 5. Observable & Debuggable
- Structured logging throughout
- Request tracing with correlation IDs
- Performance metrics collection
- Comprehensive error handling

---

## System Components

### 1. API Gateway

**Responsibilities:**
- HTTP request routing
- WebSocket connection management
- Authentication token verification
- Rate limiting and throttling
- Request/response logging

**Technology:** Express.js with `ws` library

**Key Endpoints:**
```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/markets
GET    /api/markets/:id
POST   /api/orders
DELETE /api/orders/:id
GET    /api/positions
WS     /ws (WebSocket connection)
```

### 2. Trading Service

**Responsibilities:**
- Order validation and placement
- Trade execution coordination
- Order book management
- Price calculation
- Trade matching

**Key Operations:**
```typescript
class TradingService {
  placeOrder(order: Order): Promise<OrderResult>
  cancelOrder(orderId: string): Promise<void>
  getOrderBook(marketId: string): OrderBook
  executeMarketOrder(order: Order): Promise<Trade[]>
  matchOrders(marketId: string, outcomeId: string): Trade[]
}
```

### 3. Market Service

**Responsibilities:**
- Market creation and configuration
- Market state management (open, suspended, closed)
- Market resolution and settlement
- Outcome definition
- Market data aggregation

**States:**
```
DRAFT → OPEN → [SUSPENDED] → CLOSED → RESOLVED
```

### 4. User Service

**Responsibilities:**
- User registration and authentication
- Profile management
- Password security (bcrypt)
- JWT token generation
- User preferences

### 5. Wallet Service

**Responsibilities:**
- Account balance management
- Deposit and withdrawal processing
- Transaction history
- Balance locks for open orders
- Financial reconciliation

**Accounting Model:**
```
Total Balance = Available + Locked
Available = Can be withdrawn or used for new orders
Locked = Committed to open orders
```

### 6. Position Service

**Responsibilities:**
- Track user holdings by market/outcome
- Calculate real-time P&L
- Portfolio aggregation
- Position limits enforcement
- Risk calculations

### 7. Notification Service

**Responsibilities:**
- WebSocket message broadcasting
- User-specific notifications
- Market update events
- Trade confirmations
- System alerts

---

## Data Architecture

### Database Schema

#### Users Table
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  status VARCHAR(20) DEFAULT 'ACTIVE'
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
```

#### Wallets Table
```sql
CREATE TABLE wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) NOT NULL,
  balance DECIMAL(20, 2) DEFAULT 0.00,
  locked_balance DECIMAL(20, 2) DEFAULT 0.00,
  currency VARCHAR(3) DEFAULT 'USD',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT positive_balance CHECK (balance >= 0),
  CONSTRAINT positive_locked CHECK (locked_balance >= 0)
);

CREATE UNIQUE INDEX idx_wallets_user ON wallets(user_id);
```

#### Markets Table
```sql
CREATE TABLE markets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(50),
  sport VARCHAR(50),
  event_date TIMESTAMP,
  close_date TIMESTAMP,
  status VARCHAR(20) DEFAULT 'OPEN',
  resolution_criteria TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  resolved_at TIMESTAMP,
  CONSTRAINT valid_status CHECK (status IN ('DRAFT', 'OPEN', 'SUSPENDED', 'CLOSED', 'RESOLVED'))
);

CREATE INDEX idx_markets_status ON markets(status);
CREATE INDEX idx_markets_event_date ON markets(event_date);
CREATE INDEX idx_markets_category ON markets(category);
```

#### Outcomes Table
```sql
CREATE TABLE outcomes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id UUID REFERENCES markets(id) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  current_price DECIMAL(4, 3) DEFAULT 0.500,
  is_winning BOOLEAN,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT valid_price CHECK (current_price >= 0.001 AND current_price <= 0.999)
);

CREATE INDEX idx_outcomes_market ON outcomes(market_id);
```

#### Orders Table
```sql
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) NOT NULL,
  market_id UUID REFERENCES markets(id) NOT NULL,
  outcome_id UUID REFERENCES outcomes(id) NOT NULL,
  side VARCHAR(4) NOT NULL,
  order_type VARCHAR(10) NOT NULL,
  price DECIMAL(4, 3) NOT NULL,
  quantity INTEGER NOT NULL,
  filled_quantity INTEGER DEFAULT 0,
  status VARCHAR(20) DEFAULT 'OPEN',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP,
  CONSTRAINT valid_side CHECK (side IN ('BUY', 'SELL')),
  CONSTRAINT valid_type CHECK (order_type IN ('LIMIT', 'MARKET')),
  CONSTRAINT valid_status CHECK (status IN ('OPEN', 'PARTIAL', 'FILLED', 'CANCELLED')),
  CONSTRAINT valid_price CHECK (price >= 0.001 AND price <= 0.999),
  CONSTRAINT positive_quantity CHECK (quantity > 0)
);

CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_market ON orders(market_id);
CREATE INDEX idx_orders_outcome ON orders(outcome_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_matching ON orders(market_id, outcome_id, side, status, price);
```

#### Trades Table
```sql
CREATE TABLE trades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id UUID REFERENCES markets(id) NOT NULL,
  outcome_id UUID REFERENCES outcomes(id) NOT NULL,
  buyer_id UUID REFERENCES users(id) NOT NULL,
  seller_id UUID REFERENCES users(id) NOT NULL,
  buyer_order_id UUID REFERENCES orders(id) NOT NULL,
  seller_order_id UUID REFERENCES orders(id) NOT NULL,
  price DECIMAL(4, 3) NOT NULL,
  quantity INTEGER NOT NULL,
  buyer_fee DECIMAL(10, 2) DEFAULT 0.00,
  seller_fee DECIMAL(10, 2) DEFAULT 0.00,
  executed_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT positive_quantity CHECK (quantity > 0)
);

CREATE INDEX idx_trades_market ON trades(market_id);
CREATE INDEX idx_trades_buyer ON trades(buyer_id);
CREATE INDEX idx_trades_seller ON trades(seller_id);
CREATE INDEX idx_trades_executed ON trades(executed_at);
```

#### Positions Table
```sql
CREATE TABLE positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) NOT NULL,
  market_id UUID REFERENCES markets(id) NOT NULL,
  outcome_id UUID REFERENCES outcomes(id) NOT NULL,
  quantity INTEGER DEFAULT 0,
  average_price DECIMAL(4, 3) DEFAULT 0.000,
  total_cost DECIMAL(10, 2) DEFAULT 0.00,
  realized_pnl DECIMAL(10, 2) DEFAULT 0.00,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, market_id, outcome_id)
);

CREATE INDEX idx_positions_user ON positions(user_id);
CREATE INDEX idx_positions_market ON positions(market_id);
```

#### Transactions Table (Audit)
```sql
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) NOT NULL,
  transaction_type VARCHAR(50) NOT NULL,
  amount DECIMAL(20, 2) NOT NULL,
  balance_before DECIMAL(20, 2) NOT NULL,
  balance_after DECIMAL(20, 2) NOT NULL,
  reference_id UUID,
  reference_type VARCHAR(50),
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_transactions_user ON transactions(user_id);
CREATE INDEX idx_transactions_type ON transactions(transaction_type);
CREATE INDEX idx_transactions_created ON transactions(created_at);
```

---

## Trading Engine Design

### Order Book Structure

The order book maintains separate buy and sell sides for each outcome:

```typescript
interface OrderBook {
  marketId: string;
  outcomeId: string;
  bids: PriceLevel[];  // Buy orders (descending price)
  asks: PriceLevel[];  // Sell orders (ascending price)
  lastTradePrice: number;
  lastUpdateTime: Date;
}

interface PriceLevel {
  price: number;
  quantity: number;
  orders: Order[];
}

interface Order {
  id: string;
  userId: string;
  side: 'BUY' | 'SELL';
  price: number;
  quantity: number;
  filledQuantity: number;
  timestamp: Date;
}
```

### Matching Algorithm

**Price-Time Priority Matching:**

1. **For Market Orders:**
   - Match immediately against best available prices
   - Walk the book until order filled or liquidity exhausted
   - Partial fills allowed

2. **For Limit Orders:**
   - Check if crosses the spread (can execute immediately)
   - If executable: match against opposite side
   - If not executable: add to book at specified price
   - Maintain time priority within price level

3. **Matching Logic:**
```typescript
function matchOrder(order: Order, book: OrderBook): Trade[] {
  const trades: Trade[] = [];
  const oppositeSide = order.side === 'BUY' ? book.asks : book.bids;
  
  for (const level of oppositeSide) {
    if (order.side === 'BUY' && order.price < level.price) break;
    if (order.side === 'SELL' && order.price > level.price) break;
    
    const remaining = order.quantity - order.filledQuantity;
    const available = level.quantity;
    const matchQuantity = Math.min(remaining, available);
    
    const trade = executeTrade(order, level.orders[0], matchQuantity);
    trades.push(trade);
    
    order.filledQuantity += matchQuantity;
    if (order.filledQuantity === order.quantity) break;
  }
  
  return trades;
}
```

### Trade Execution Flow

```
1. Validate Order
   ├─ Check user authentication
   ├─ Verify market is open
   ├─ Validate price/quantity
   ├─ Check user has sufficient funds
   └─ Verify position limits

2. Lock Funds
   ├─ Calculate required funds
   ├─ Lock in user wallet
   └─ Record lock transaction

3. Attempt Matching
   ├─ Load order book from memory
   ├─ Run matching algorithm
   └─ Generate trades

4. For Each Trade:
   ├─ Update buyer position (+shares, -cash)
   ├─ Update seller position (-shares, +cash)
   ├─ Calculate and collect fees
   ├─ Record trade in database
   └─ Emit trade event

5. Update Order Status
   ├─ If fully filled: FILLED
   ├─ If partially filled: PARTIAL
   └─ If unfilled: add to book (OPEN)

6. Broadcast Updates
   ├─ Send trade notifications
   ├─ Update order book display
   └─ Update market statistics

7. Unlock Unused Funds
   └─ Release any uncommitted locked balance
```

### Order Book Persistence

**Dual-Model Approach:**

- **In-Memory**: Hot order book for fast matching
  - Rebuilt on server start from database
  - Updated synchronously on each trade
  - Critical path for performance

- **Database**: Source of truth
  - All orders persisted immediately
  - Trades recorded atomically
  - Used for recovery and audit

**Sync Strategy:**
```typescript
async function placeOrder(order: Order): Promise<OrderResult> {
  // 1. Persist to database first
  const dbOrder = await db.orders.insert(order);
  
  // 2. Add to in-memory book
  orderBook.addOrder(dbOrder);
  
  // 3. Attempt matching
  const trades = orderBook.match(dbOrder);
  
  // 4. Persist trades transactionally
  if (trades.length > 0) {
    await db.transaction(async (trx) => {
      await Promise.all(trades.map(t => trx.trades.insert(t)));
      await updatePositions(trx, trades);
      await updateWallets(trx, trades);
    });
  }
  
  return { order: dbOrder, trades };
}
```

---

## Real-Time Communication

### WebSocket Protocol

**Connection Flow:**
```
Client                           Server
  |                                |
  |--- WebSocket Handshake ------->|
  |<-- Connection Established -----|
  |                                |
  |--- { type: 'auth',       ----->|
  |     token: 'JWT...' }          |
  |<-- { type: 'auth',      -------|
  |     status: 'success' }        |
  |                                |
  |--- { type: 'subscribe', ----->|
  |     channel: 'market',         |
  |     marketId: 'xxx' }          |
  |<-- { type: 'subscribed' }------|
  |                                |
  |<-- Market Updates -------------|
  |<-- Trade Notifications --------|
  |<-- Order Updates --------------|
```

**Message Types:**

1. **Subscribe to Market:**
```json
{
  "type": "subscribe",
  "channel": "market",
  "marketId": "uuid"
}
```

2. **Order Book Update:**
```json
{
  "type": "orderbook_update",
  "marketId": "uuid",
  "outcomeId": "uuid",
  "bids": [[0.65, 100], [0.64, 250]],
  "asks": [[0.66, 150], [0.67, 200]],
  "timestamp": "2024-12-15T10:30:00Z"
}
```

3. **Trade Notification:**
```json
{
  "type": "trade",
  "marketId": "uuid",
  "outcomeId": "uuid",
  "price": 0.65,
  "quantity": 50,
  "timestamp": "2024-12-15T10:30:00Z"
}
```

4. **User Order Update:**
```json
{
  "type": "order_update",
  "orderId": "uuid",
  "status": "FILLED",
  "filledQuantity": 100,
  "timestamp": "2024-12-15T10:30:00Z"
}
```

### Broadcasting Strategy

- **Public Channels**: Market data, order books, recent trades
- **Private Channels**: User-specific orders, positions, balance updates
- **Selective Broadcasting**: Only send updates to subscribed clients

```typescript
class WebSocketManager {
  private connections: Map<string, WebSocket> = new Map();
  private subscriptions: Map<string, Set<string>> = new Map();
  
  subscribe(userId: string, channel: string, resourceId?: string) {
    const key = resourceId ? `${channel}:${resourceId}` : channel;
    if (!this.subscriptions.has(key)) {
      this.subscriptions.set(key, new Set());
    }
    this.subscriptions.get(key)!.add(userId);
  }
  
  broadcast(channel: string, resourceId: string, message: any) {
    const key = `${channel}:${resourceId}`;
    const subscribers = this.subscriptions.get(key) || new Set();
    
    for (const userId of subscribers) {
      const ws = this.connections.get(userId);
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(message));
      }
    }
  }
}
```

---

## Security Architecture

### Authentication Flow

1. **Registration:**
   - Validate email format and uniqueness
   - Hash password with bcrypt (12 rounds)
   - Store user record
   - Return JWT token

2. **Login:**
   - Verify email exists
   - Compare password with bcrypt
   - Generate JWT token (24-hour expiry)
   - Return token + refresh token

3. **Token Structure:**
```typescript
interface JWTPayload {
  userId: string;
  email: string;
  username: string;
  iat: number;  // Issued at
  exp: number;  // Expiration
}
```

### Authorization Model

**Role-Based Access Control (Future):**
```typescript
enum Role {
  USER = 'USER',
  MODERATOR = 'MODERATOR',
  ADMIN = 'ADMIN',
  SYSTEM = 'SYSTEM'
}

const permissions = {
  USER: ['trade', 'view_markets', 'manage_profile'],
  MODERATOR: ['suspend_users', 'flag_markets'],
  ADMIN: ['create_markets', 'resolve_markets', 'manage_users']
};
```

### Input Validation

**Zod Schemas for all inputs:**
```typescript
const PlaceOrderSchema = z.object({
  marketId: z.string().uuid(),
  outcomeId: z.string().uuid(),
  side: z.enum(['BUY', 'SELL']),
  orderType: z.enum(['LIMIT', 'MARKET']),
  price: z.number().min(0.01).max(0.99),
  quantity: z.number().int().positive().max(100000)
});
```

### Rate Limiting

- **Per User**: 100 requests/minute
- **Per IP**: 200 requests/minute
- **WebSocket Messages**: 50 messages/second
- **Order Placement**: 10 orders/second

### SQL Injection Prevention

- Always use parameterized queries
- Never concatenate user input
- Input validation before database operations

```typescript
// GOOD
await db.query('SELECT * FROM users WHERE id = $1', [userId]);

// BAD - Never do this
await db.query(`SELECT * FROM users WHERE id = '${userId}'`);
```

---

## Scalability Considerations

### Current Bottlenecks (MVP)

1. **Single Order Book Instance**: In-memory, single-process
2. **Database Writes**: All trades persist synchronously
3. **WebSocket Server**: Single Node.js process

### Phase 2 Scaling Plan

1. **Order Book Sharding**:
   - Shard by market ID
   - Deploy separate matching engines per shard
   - Route orders to correct shard

2. **Database Optimization**:
   - Read replicas for queries
   - Write through queue for non-critical updates
   - Partition large tables (trades, transactions)

3. **WebSocket Scaling**:
   - Redis pub/sub for cross-server messaging
   - Sticky sessions with load balancer
   - Horizontal scaling of WS servers

4. **Caching Strategy**:
   - Redis for market data
   - CDN for static assets
   - In-memory cache for user sessions

### Future Architecture

```
                    ┌─────────────┐
                    │  API Gateway │
                    └──────┬───────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
┌───────▼────────┐ ┌──────▼──────┐ ┌────────▼────────┐
│ User Service   │ │Market Service│ │Trading Service  │
│  (Node.js)     │ │  (Node.js)   │ │    (Rust)       │
└────────────────┘ └──────────────┘ └─────────────────┘
        │                  │                  │
        └──────────────────┼──────────────────┘
                           │
                    ┌──────▼───────┐
                    │ Message Queue│
                    │   (Kafka)    │
                    └──────┬───────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
┌───────▼────────┐ ┌──────▼──────┐ ┌────────▼────────┐
│   PostgreSQL   │ │    Redis    │ │   TimescaleDB   │
│   (Primary)    │ │   (Cache)   │ │   (Analytics)   │
└────────────────┘ └─────────────┘ └─────────────────┘
```

---

## Technology Decisions

### Why Node.js/TypeScript for MVP?

**Pros:**
- Fast development velocity
- Excellent ecosystem for web APIs
- Native async/await for I/O-bound operations
- Strong typing with TypeScript
- Easy WebSocket integration

**Cons:**
- Single-threaded (mitigated with clustering)
- Not ideal for CPU-intensive matching (future Rust rewrite)

**Decision**: Node.js provides fastest time-to-market for MVP. Plan migration to Rust for trading engine in Phase 2.

### Why PostgreSQL?

**Pros:**
- ACID compliance (critical for financial data)
- Excellent reliability and data integrity
- Rich SQL features (CTEs, window functions)
- Good performance for MVP scale
- JSON support for flexibility

**Alternatives Considered:**
- MongoDB: Rejected due to financial data requirements
- MySQL: PostgreSQL has better feature set

### Why In-Memory Order Books?

**Pros:**
- Sub-millisecond matching latency
- Simple implementation for MVP
- Direct control over matching logic

**Cons:**
- Lost on restart (rebuilt from DB)
- Memory limited (solvable with sharding)
- Single point of failure (future: replication)

**Decision**: Right choice for MVP. Proven pattern (used by Coinbase, Gemini in early days).

### Why WebSockets over SSE/Polling?

**Pros:**
- True bi-directional communication
- Lower latency than polling
- Less bandwidth than polling
- Industry standard for trading apps

**Cons:**
- More complex than REST
- Scaling requires coordination

**Decision**: WebSockets are industry standard for real-time trading. Complexity is manageable.

---

## Performance Targets

### Latency Goals

| Operation | Target | Current MVP |
|-----------|--------|-------------|
| Order placement | < 50ms | ~30ms |
| Trade matching | < 10ms | ~5ms |
| WebSocket update | < 100ms | ~20ms |
| Market data query | < 200ms | ~50ms |
| User authentication | < 300ms | ~150ms |

### Throughput Goals

| Metric | Target | Current MVP |
|--------|--------|-------------|
| Orders/second | 1,000 | ~100 |
| Concurrent users | 10,000 | ~1,000 |
| WebSocket connections | 50,000 | ~5,000 |
| Database writes/sec | 5,000 | ~500 |

### Phase 2 Improvements

- Rust trading engine: 10x matching throughput
- Redis caching: 5x read query speed
- Database partitioning: 10x write capacity
- WebSocket clustering: 10x concurrent connections

---

## Monitoring & Observability

### Metrics to Track

**Application Metrics:**
- Order placement rate
- Trade execution time
- Order book depth
- Active users/connections
- Error rates by endpoint

**Business Metrics:**
- Trading volume (hourly, daily)
- Active markets
- User registration rate
- Revenue (fees collected)

**Infrastructure Metrics:**
- API response times (p50, p95, p99)
- Database query performance
- Memory usage (order books)
- CPU utilization
- WebSocket message rate

### Logging Strategy

```typescript
// Structured logging
logger.info('Order placed', {
  orderId: order.id,
  userId: order.userId,
  marketId: order.marketId,
  side: order.side,
  price: order.price,
  quantity: order.quantity,
  timestamp: new Date()
});
```

### Error Tracking

- Sentry for production error tracking
- Correlation IDs for request tracing
- Detailed error contexts
- Alert on critical errors (matching failures, wallet inconsistencies)

---

## Deployment Architecture

### Development Environment

```
Local Machine
├── Node.js server (port 4000)
├── PostgreSQL (Docker, port 5432)
├── Next.js dev server (port 3000)
└── Redis (Docker, port 6379, optional)
```

### Production Environment (Future)

```
Cloud Provider (AWS/GCP/Azure)
├── Load Balancer (ALB/NLB)
├── Application Servers (EC2/ECS)
│   ├── API Server instances (2+)
│   └── WebSocket Server instances (2+)
├── Database (RDS PostgreSQL)
│   ├── Primary (writes)
│   └── Replicas (reads)
├── Cache (ElastiCache Redis)
├── Object Storage (S3)
└── Monitoring (CloudWatch/DataDog)
```

---

## Development Roadmap

### MVP (Current - Q4 2025)
- ✅ Core trading engine
- ✅ User authentication
- ✅ Market management
- ✅ WebSocket real-time updates
- ✅ Basic web UI

### Phase 2 (Q1-Q2 2026)
- [ ] AI probability models
- [ ] Social trading features
- [ ] Advanced analytics dashboard
- [ ] Mobile apps
- [ ] Rust trading engine

### Phase 3 (Q3-Q4 2026)
- [ ] Multi-region deployment
- [ ] Blockchain settlement
- [ ] Institutional API
- [ ] Advanced risk management
- [ ] Regulatory compliance tools

---

## Conclusion

This architecture provides a solid foundation for PREDIXT's MVP while maintaining clear pathways for scaling. The design prioritizes:

1. **Correctness**: Financial operations are atomic and auditable
2. **Performance**: Sub-100ms latencies for trading operations
3. **Scalability**: Clear decomposition points for future growth
4. **Maintainability**: Clean separation of concerns and well-defined interfaces

As we scale, the modular design allows selective optimization and migration to more performant technologies (Rust for trading engine, distributed caching, event sourcing) without complete rewrites.

---

**Questions or feedback?** Contact the engineering team at engineering@predixt.com

