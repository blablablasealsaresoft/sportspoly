import { Server as HTTPServer } from 'http';
import { WebSocket, WebSocketServer as WSServer } from 'ws';
import { AuthService } from '../services/AuthService';
import { UUID } from '@predixt/shared';

export interface WebSocketClient extends WebSocket {
  userId?: UUID;
  subscriptions: Set<string>;
  isAlive: boolean;
}

export class WebSocketServer {
  private wss: WSServer;
  private clients: Map<UUID, WebSocketClient> = new Map();
  private channelSubscriptions: Map<string, Set<UUID>> = new Map();

  constructor(server: HTTPServer) {
    this.wss = new WSServer({ server, path: '/ws' });

    this.wss.on('connection', (ws: WebSocketClient, req) => {
      console.log('New WebSocket connection');

      ws.subscriptions = new Set();
      ws.isAlive = true;

      ws.on('pong', () => {
        ws.isAlive = true;
      });

      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleMessage(ws, message);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
          this.sendError(ws, 'Invalid message format');
        }
      });

      ws.on('close', () => {
        if (ws.userId) {
          this.handleDisconnect(ws);
        }
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
      });
    });

    // Heartbeat to detect broken connections
    setInterval(() => {
      this.wss.clients.forEach((ws: WebSocketClient) => {
        if (!ws.isAlive) {
          return ws.terminate();
        }

        ws.isAlive = false;
        ws.ping();
      });
    }, 30000);

    console.log('WebSocket server initialized');
  }

  private handleMessage(ws: WebSocketClient, message: any): void {
    switch (message.type) {
      case 'auth':
        this.handleAuth(ws, message.token);
        break;

      case 'subscribe':
        this.handleSubscribe(ws, message);
        break;

      case 'unsubscribe':
        this.handleUnsubscribe(ws, message);
        break;

      default:
        this.sendError(ws, 'Unknown message type');
    }
  }

  private handleAuth(ws: WebSocketClient, token: string): void {
    try {
      const payload = AuthService.verifyToken(token);

      ws.userId = payload.userId;
      this.clients.set(payload.userId, ws);

      this.send(ws, {
        type: 'auth',
        status: 'success',
        userId: payload.userId,
      });

      console.log(`User ${payload.userId} authenticated`);
    } catch (error) {
      this.sendError(ws, 'Authentication failed');
    }
  }

  private handleSubscribe(ws: WebSocketClient, message: any): void {
    if (!ws.userId) {
      this.sendError(ws, 'Must authenticate first');
      return;
    }

    const { channel, marketId } = message;
    let subscriptionKey: string;

    switch (channel) {
      case 'market':
        if (!marketId) {
          this.sendError(ws, 'Market ID required');
          return;
        }
        subscriptionKey = `market:${marketId}`;
        break;

      case 'user':
        subscriptionKey = `user:${ws.userId}`;
        break;

      default:
        this.sendError(ws, 'Unknown channel');
        return;
    }

    // Add to client subscriptions
    ws.subscriptions.add(subscriptionKey);

    // Add to channel subscriptions
    if (!this.channelSubscriptions.has(subscriptionKey)) {
      this.channelSubscriptions.set(subscriptionKey, new Set());
    }
    this.channelSubscriptions.get(subscriptionKey)!.add(ws.userId);

    this.send(ws, {
      type: 'subscribed',
      channel,
      marketId,
    });

    console.log(`User ${ws.userId} subscribed to ${subscriptionKey}`);
  }

  private handleUnsubscribe(ws: WebSocketClient, message: any): void {
    if (!ws.userId) return;

    const { channel, marketId } = message;
    let subscriptionKey: string;

    switch (channel) {
      case 'market':
        subscriptionKey = `market:${marketId}`;
        break;

      case 'user':
        subscriptionKey = `user:${ws.userId}`;
        break;

      default:
        return;
    }

    // Remove from client subscriptions
    ws.subscriptions.delete(subscriptionKey);

    // Remove from channel subscriptions
    const subscribers = this.channelSubscriptions.get(subscriptionKey);
    if (subscribers) {
      subscribers.delete(ws.userId);
      if (subscribers.size === 0) {
        this.channelSubscriptions.delete(subscriptionKey);
      }
    }

    this.send(ws, {
      type: 'unsubscribed',
      channel,
      marketId,
    });
  }

  private handleDisconnect(ws: WebSocketClient): void {
    if (!ws.userId) return;

    // Remove from all subscriptions
    for (const subscription of ws.subscriptions) {
      const subscribers = this.channelSubscriptions.get(subscription);
      if (subscribers) {
        subscribers.delete(ws.userId);
        if (subscribers.size === 0) {
          this.channelSubscriptions.delete(subscription);
        }
      }
    }

    this.clients.delete(ws.userId);
    console.log(`User ${ws.userId} disconnected`);
  }

  // Public methods for broadcasting

  public broadcastToMarket(marketId: UUID, message: any): void {
    const subscriptionKey = `market:${marketId}`;
    this.broadcastToChannel(subscriptionKey, message);
  }

  public broadcastToUser(userId: UUID, message: any): void {
    const client = this.clients.get(userId);
    if (client && client.readyState === WebSocket.OPEN) {
      this.send(client, message);
    }
  }

  public broadcastOrderBookUpdate(marketId: UUID, outcomeId: UUID, orderBook: any): void {
    this.broadcastToMarket(marketId, {
      type: 'orderbook_update',
      marketId,
      outcomeId,
      bids: orderBook.bids.map((level: any) => [level.price, level.quantity]),
      asks: orderBook.asks.map((level: any) => [level.price, level.quantity]),
      timestamp: new Date().toISOString(),
    });
  }

  public broadcastTrade(marketId: UUID, trade: any): void {
    this.broadcastToMarket(marketId, {
      type: 'trade',
      marketId: trade.marketId,
      outcomeId: trade.outcomeId,
      price: trade.price,
      quantity: trade.quantity,
      timestamp: trade.executedAt || new Date().toISOString(),
    });

    // Also notify buyer and seller
    this.broadcastToUser(trade.buyerId, {
      type: 'order_update',
      orderId: trade.buyerOrderId,
      status: 'FILLED',
      timestamp: new Date().toISOString(),
    });

    this.broadcastToUser(trade.sellerId, {
      type: 'order_update',
      orderId: trade.sellerOrderId,
      status: 'FILLED',
      timestamp: new Date().toISOString(),
    });
  }

  private broadcastToChannel(channel: string, message: any): void {
    const subscribers = this.channelSubscriptions.get(channel);
    if (!subscribers) return;

    for (const userId of subscribers) {
      const client = this.clients.get(userId);
      if (client && client.readyState === WebSocket.OPEN) {
        this.send(client, message);
      }
    }
  }

  private send(ws: WebSocket, message: any): void {
    try {
      ws.send(JSON.stringify(message));
    } catch (error) {
      console.error('Error sending message:', error);
    }
  }

  private sendError(ws: WebSocket, message: string): void {
    this.send(ws, {
      type: 'error',
      message,
    });
  }
}

// Singleton instance
let wsServerInstance: WebSocketServer | null = null;

export function initWebSocketServer(server: HTTPServer): WebSocketServer {
  if (!wsServerInstance) {
    wsServerInstance = new WebSocketServer(server);
  }
  return wsServerInstance;
}

export function getWebSocketServer(): WebSocketServer {
  if (!wsServerInstance) {
    throw new Error('WebSocket server not initialized');
  }
  return wsServerInstance;
}

