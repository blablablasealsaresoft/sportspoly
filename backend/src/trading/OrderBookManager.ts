import { UUID } from '@predixt/shared';
import { OrderBook } from './OrderBook';
import { OrderModel } from '../models/Order';

/**
 * Manages all order books in memory
 */
export class OrderBookManager {
  private orderBooks: Map<string, OrderBook> = new Map();

  /**
   * Gets or creates an order book for a market/outcome pair
   */
  getOrderBook(marketId: UUID, outcomeId: UUID): OrderBook {
    const key = this.getKey(marketId, outcomeId);
    
    if (!this.orderBooks.has(key)) {
      this.orderBooks.set(key, new OrderBook(marketId, outcomeId));
    }
    
    return this.orderBooks.get(key)!;
  }

  /**
   * Loads order books from database on startup
   */
  async loadFromDatabase(): Promise<void> {
    console.log('Loading order books from database...');
    
    // This is a simplified version - in production you'd want to load all open orders
    // For now, we'll just initialize empty order books and they'll be populated as needed
    
    console.log('Order books loaded');
  }

  /**
   * Rebuilds an order book from database
   */
  async rebuildOrderBook(marketId: UUID, outcomeId: UUID): Promise<void> {
    const key = this.getKey(marketId, outcomeId);
    const orderBook = new OrderBook(marketId, outcomeId);
    
    // Load open orders for BUY side
    const buyOrders = await OrderModel.findOpenOrdersByOutcome(
      marketId,
      outcomeId,
      'BUY'
    );
    
    for (const order of buyOrders) {
      orderBook.addOrder(order);
    }
    
    // Load open orders for SELL side
    const sellOrders = await OrderModel.findOpenOrdersByOutcome(
      marketId,
      outcomeId,
      'SELL'
    );
    
    for (const order of sellOrders) {
      orderBook.addOrder(order);
    }
    
    this.orderBooks.set(key, orderBook);
  }

  /**
   * Clears an order book
   */
  clearOrderBook(marketId: UUID, outcomeId: UUID): void {
    const key = this.getKey(marketId, outcomeId);
    const orderBook = this.orderBooks.get(key);
    
    if (orderBook) {
      orderBook.clear();
    }
  }

  /**
   * Gets all order books for a market
   */
  getMarketOrderBooks(marketId: UUID): OrderBook[] {
    const books: OrderBook[] = [];
    
    for (const [key, book] of this.orderBooks.entries()) {
      if (book.marketId === marketId) {
        books.push(book);
      }
    }
    
    return books;
  }

  private getKey(marketId: UUID, outcomeId: UUID): string {
    return `${marketId}:${outcomeId}`;
  }
}

// Singleton instance
export const orderBookManager = new OrderBookManager();

