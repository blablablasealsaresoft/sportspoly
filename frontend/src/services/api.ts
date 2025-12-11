import axios from 'axios';
import type {
  Market,
  Order,
  Position,
  Trade,
  Wallet,
  PlaceOrderRequest,
  PlaceOrderResponse,
  AuthResponse,
  OrderBook,
} from '@predixt/shared';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth
export const authAPI = {
  register: (username: string, email: string, password: string) =>
    api.post<AuthResponse>('/auth/register', { username, email, password }),

  login: (email: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { email, password }),
};

// Markets
export const marketsAPI = {
  getAll: (status?: string) =>
    api.get<Market[]>('/markets', { params: { status } }),

  getById: (marketId: string) =>
    api.get<Market>(`/markets/${marketId}`),

  getOrderBook: (marketId: string, outcomeId: string) =>
    api.get<OrderBook>(`/markets/${marketId}/outcomes/${outcomeId}/orderbook`),

  getTrades: (marketId: string, limit?: number) =>
    api.get<Trade[]>(`/markets/${marketId}/trades`, { params: { limit } }),
};

// Orders
export const ordersAPI = {
  place: (request: PlaceOrderRequest) =>
    api.post<PlaceOrderResponse>('/orders', request),

  getMyOrders: () =>
    api.get<Order[]>('/orders'),

  cancel: (orderId: string) =>
    api.delete<Order>(`/orders/${orderId}`),
};

// Users
export const usersAPI = {
  getProfile: () =>
    api.get('/users/me'),

  getWallet: () =>
    api.get<Wallet>('/users/me/wallet'),

  deposit: (amount: number) =>
    api.post<Wallet>('/users/me/deposit', { amount }),

  getPositions: () =>
    api.get<Position[]>('/users/me/positions'),

  getTrades: (limit?: number) =>
    api.get<Trade[]>('/users/me/trades', { params: { limit } }),
};

export default api;

