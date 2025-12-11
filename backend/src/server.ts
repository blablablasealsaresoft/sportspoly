import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createServer } from 'http';
import { config } from './config/config';
import { initWebSocketServer } from './websocket/WebSocketServer';
import { orderBookManager } from './trading/OrderBookManager';
import { errorHandler } from './middleware/errorHandler';

// Import routes
import authRoutes from './api/auth.routes';
import marketsRoutes from './api/markets.routes';
import ordersRoutes from './api/orders.routes';
import usersRoutes from './api/users.routes';

const app = express();
const server = createServer(app);

// Middleware
app.use(helmet());
app.use(cors({
  origin: config.cors.origin,
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv,
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/markets', marketsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/users', usersRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: 'The requested resource was not found',
  });
});

// Error handler
app.use(errorHandler);

// Initialize WebSocket server
const wsServer = initWebSocketServer(server);

// Startup
async function start() {
  try {
    // Load order books from database
    await orderBookManager.loadFromDatabase();
    console.log('✓ Order books loaded');

    // Start server
    server.listen(config.port, () => {
      console.log(`
╔═══════════════════════════════════════════════╗
║                                               ║
║         PREDIXT API Server v1.0               ║
║   Sports Prediction Market Platform           ║
║                                               ║
╚═══════════════════════════════════════════════╝

🚀 Server running on port ${config.port}
🌍 Environment: ${config.nodeEnv}
📡 API: http://localhost:${config.port}
🔌 WebSocket: ws://localhost:${config.port}/ws
📚 Health: http://localhost:${config.port}/health

Ready to accept connections...
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, closing server...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

start();

