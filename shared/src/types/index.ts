// Shared TypeScript types for PREDIXT platform

export type UUID = string;

// User Types
export interface User {
  id: UUID;
  username: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
  status: UserStatus;
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  CLOSED = 'CLOSED'
}

// Wallet Types
export interface Wallet {
  id: UUID;
  userId: UUID;
  balance: number;
  lockedBalance: number;
  currency: string;
  createdAt: Date;
  updatedAt: Date;
}

// Market Types
export interface Market {
  id: UUID;
  title: string;
  description: string;
  category: string;
  sport: string;
  eventDate: Date;
  closeDate: Date;
  status: MarketStatus;
  resolutionCriteria: string;
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
  outcomes: Outcome[];
}

export enum MarketStatus {
  DRAFT = 'DRAFT',
  OPEN = 'OPEN',
  SUSPENDED = 'SUSPENDED',
  CLOSED = 'CLOSED',
  RESOLVED = 'RESOLVED'
}

export interface Outcome {
  id: UUID;
  marketId: UUID;
  name: string;
  description?: string;
  currentPrice: number;
  isWinning?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Order Types
export interface Order {
  id: UUID;
  userId: UUID;
  marketId: UUID;
  outcomeId: UUID;
  side: OrderSide;
  orderType: OrderType;
  price: number;
  quantity: number;
  filledQuantity: number;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
  expiresAt?: Date;
}

export enum OrderSide {
  BUY = 'BUY',
  SELL = 'SELL'
}

export enum OrderType {
  LIMIT = 'LIMIT',
  MARKET = 'MARKET'
}

export enum OrderStatus {
  OPEN = 'OPEN',
  PARTIAL = 'PARTIAL',
  FILLED = 'FILLED',
  CANCELLED = 'CANCELLED'
}

// Trade Types
export interface Trade {
  id: UUID;
  marketId: UUID;
  outcomeId: UUID;
  buyerId: UUID;
  sellerId: UUID;
  buyerOrderId: UUID;
  sellerOrderId: UUID;
  price: number;
  quantity: number;
  buyerFee: number;
  sellerFee: number;
  executedAt: Date;
}

// Position Types
export interface Position {
  id: UUID;
  userId: UUID;
  marketId: UUID;
  outcomeId: UUID;
  quantity: number;
  averagePrice: number;
  totalCost: number;
  realizedPnl: number;
  createdAt: Date;
  updatedAt: Date;
}

// Order Book Types
export interface OrderBook {
  marketId: UUID;
  outcomeId: UUID;
  bids: PriceLevel[];
  asks: PriceLevel[];
  lastTradePrice?: number;
  lastUpdateTime: Date;
}

export interface PriceLevel {
  price: number;
  quantity: number;
  orderCount: number;
}

// Transaction Types
export interface Transaction {
  id: UUID;
  userId: UUID;
  transactionType: TransactionType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  referenceId?: UUID;
  referenceType?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
}

export enum TransactionType {
  DEPOSIT = 'DEPOSIT',
  WITHDRAWAL = 'WITHDRAWAL',
  TRADE_BUY = 'TRADE_BUY',
  TRADE_SELL = 'TRADE_SELL',
  FEE = 'FEE',
  SETTLEMENT = 'SETTLEMENT',
  REFUND = 'REFUND'
}

// API Request/Response Types
export interface PlaceOrderRequest {
  marketId: UUID;
  outcomeId: UUID;
  side: OrderSide;
  orderType: OrderType;
  price: number;
  quantity: number;
}

export interface PlaceOrderResponse {
  order: Order;
  trades: Trade[];
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface DepositRequest {
  amount: number;
}

export interface WithdrawalRequest {
  amount: number;
}

// WebSocket Message Types
export type WebSocketMessage = 
  | SubscribeMessage
  | UnsubscribeMessage
  | AuthMessage
  | OrderBookUpdateMessage
  | TradeMessage
  | OrderUpdateMessage
  | PositionUpdateMessage
  | ErrorMessage;

export interface SubscribeMessage {
  type: 'subscribe';
  channel: 'market' | 'user' | 'orderbook';
  marketId?: UUID;
}

export interface UnsubscribeMessage {
  type: 'unsubscribe';
  channel: 'market' | 'user' | 'orderbook';
  marketId?: UUID;
}

export interface AuthMessage {
  type: 'auth';
  token: string;
}

export interface OrderBookUpdateMessage {
  type: 'orderbook_update';
  marketId: UUID;
  outcomeId: UUID;
  bids: [number, number][];
  asks: [number, number][];
  timestamp: string;
}

export interface TradeMessage {
  type: 'trade';
  marketId: UUID;
  outcomeId: UUID;
  price: number;
  quantity: number;
  timestamp: string;
}

export interface OrderUpdateMessage {
  type: 'order_update';
  orderId: UUID;
  status: OrderStatus;
  filledQuantity: number;
  timestamp: string;
}

export interface PositionUpdateMessage {
  type: 'position_update';
  position: Position;
  timestamp: string;
}

export interface ErrorMessage {
  type: 'error';
  message: string;
  code?: string;
}

// API Error Types
export interface APIError {
  error: string;
  message: string;
  code?: string;
  details?: any;
}

// Portfolio Types
export interface Portfolio {
  userId: UUID;
  totalValue: number;
  availableBalance: number;
  lockedBalance: number;
  positions: PositionWithMarket[];
  totalPnl: number;
}

export interface PositionWithMarket extends Position {
  market: Market;
  outcome: Outcome;
  currentValue: number;
  unrealizedPnl: number;
}

// Statistics Types
export interface MarketStatistics {
  marketId: UUID;
  totalVolume: number;
  totalTrades: number;
  activeOrders: number;
  uniqueTraders: number;
  priceChange24h: Record<UUID, number>;
}

export interface UserStatistics {
  userId: UUID;
  totalTrades: number;
  totalVolume: number;
  winRate: number;
  totalPnl: number;
  activePositions: number;
}

