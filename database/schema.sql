-- PREDIXT Database Schema
-- PostgreSQL 14+

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  status VARCHAR(20) DEFAULT 'ACTIVE',
  CONSTRAINT valid_status CHECK (status IN ('ACTIVE', 'SUSPENDED', 'CLOSED'))
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_status ON users(status);

-- Wallets table
CREATE TABLE wallets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  balance DECIMAL(20, 2) DEFAULT 0.00,
  locked_balance DECIMAL(20, 2) DEFAULT 0.00,
  currency VARCHAR(3) DEFAULT 'USD',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT positive_balance CHECK (balance >= 0),
  CONSTRAINT positive_locked CHECK (locked_balance >= 0),
  UNIQUE(user_id, currency)
);

CREATE UNIQUE INDEX idx_wallets_user ON wallets(user_id);

-- Markets table
CREATE TABLE markets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
CREATE INDEX idx_markets_sport ON markets(sport);

-- Outcomes table
CREATE TABLE outcomes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  market_id UUID REFERENCES markets(id) ON DELETE CASCADE NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  current_price DECIMAL(4, 3) DEFAULT 0.500,
  is_winning BOOLEAN DEFAULT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT valid_price CHECK (current_price >= 0.001 AND current_price <= 0.999)
);

CREATE INDEX idx_outcomes_market ON outcomes(market_id);

-- Orders table
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  market_id UUID REFERENCES markets(id) ON DELETE CASCADE NOT NULL,
  outcome_id UUID REFERENCES outcomes(id) ON DELETE CASCADE NOT NULL,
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
  CONSTRAINT positive_quantity CHECK (quantity > 0),
  CONSTRAINT valid_filled CHECK (filled_quantity >= 0 AND filled_quantity <= quantity)
);

CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_market ON orders(market_id);
CREATE INDEX idx_orders_outcome ON orders(outcome_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_matching ON orders(market_id, outcome_id, side, status, price);
CREATE INDEX idx_orders_created ON orders(created_at);

-- Trades table
CREATE TABLE trades (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  market_id UUID REFERENCES markets(id) ON DELETE CASCADE NOT NULL,
  outcome_id UUID REFERENCES outcomes(id) ON DELETE CASCADE NOT NULL,
  buyer_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  seller_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  buyer_order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  seller_order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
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

-- Positions table
CREATE TABLE positions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  market_id UUID REFERENCES markets(id) ON DELETE CASCADE NOT NULL,
  outcome_id UUID REFERENCES outcomes(id) ON DELETE CASCADE NOT NULL,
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

-- Transactions table (audit trail)
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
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

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_wallets_updated_at BEFORE UPDATE ON wallets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_markets_updated_at BEFORE UPDATE ON markets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_outcomes_updated_at BEFORE UPDATE ON outcomes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_positions_updated_at BEFORE UPDATE ON positions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Views for common queries
CREATE VIEW active_markets AS
SELECT m.*, 
  COUNT(DISTINCT o.id) as outcome_count,
  COUNT(DISTINCT ord.user_id) as trader_count
FROM markets m
LEFT JOIN outcomes o ON m.id = o.market_id
LEFT JOIN orders ord ON m.id = ord.market_id
WHERE m.status = 'OPEN'
GROUP BY m.id;

CREATE VIEW user_portfolio AS
SELECT 
  p.user_id,
  p.market_id,
  p.outcome_id,
  p.quantity,
  p.average_price,
  p.total_cost,
  p.realized_pnl,
  o.current_price,
  (p.quantity * o.current_price) as current_value,
  (p.quantity * o.current_price - p.total_cost) as unrealized_pnl,
  m.title as market_title,
  out.name as outcome_name,
  m.status as market_status
FROM positions p
JOIN markets m ON p.market_id = m.id
JOIN outcomes out ON p.outcome_id = out.id
JOIN outcomes o ON p.outcome_id = o.id
WHERE p.quantity > 0;

