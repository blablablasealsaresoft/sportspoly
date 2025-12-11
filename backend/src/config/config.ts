import * as dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  database: {
    url: process.env.DATABASE_URL || 'postgresql://predixt:predixt@localhost:5432/predixt',
  },
  
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  },
  
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  },
  
  trading: {
    feeRate: parseFloat(process.env.TRADING_FEE_RATE || '0.02'),
    minOrderSize: parseInt(process.env.MIN_ORDER_SIZE || '1', 10),
    maxOrderSize: parseInt(process.env.MAX_ORDER_SIZE || '100000', 10),
    minPrice: parseFloat(process.env.MIN_PRICE || '0.01'),
    maxPrice: parseFloat(process.env.MAX_PRICE || '0.99'),
  },
};

