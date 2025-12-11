import { Order, OrderSide, PriceLevel, UUID } from '@predixt/shared';

export class OrderBook {
  public marketId: UUID;
  public outcomeId: UUID;
  private bids: Map<number, Order[]> = new Map(); // Buy orders
  private asks: Map<number, Order[]> = new Map(); // Sell orders
  public lastTradePrice?: number;
  public lastUpdateTime: Date = new Date();

  constructor(marketId: UUID, outcomeId: UUID) {
    this.marketId = marketId;
    this.outcomeId = outcomeId;
  }

  addOrder(order: Order): void {
    const book = order.side === OrderSide.BUY ? this.bids : this.asks;
    
    if (!book.has(order.price)) {
      book.set(order.price, []);
    }
    
    book.get(order.price)!.push(order);
    this.lastUpdateTime = new Date();
  }

  removeOrder(orderId: UUID, side: OrderSide, price: number): void {
    const book = side === OrderSide.BUY ? this.bids : this.asks;
    const orders = book.get(price);
    
    if (orders) {
      const index = orders.findIndex(o => o.id === orderId);
      if (index !== -1) {
        orders.splice(index, 1);
        if (orders.length === 0) {
          book.delete(price);
        }
      }
    }
    
    this.lastUpdateTime = new Date();
  }

  updateOrder(order: Order): void {
    this.removeOrder(order.id, order.side, order.price);
    if (order.status === 'OPEN' || order.status === 'PARTIAL') {
      this.addOrder(order);
    }
  }

  getBestBid(): number | null {
    if (this.bids.size === 0) return null;
    return Math.max(...Array.from(this.bids.keys()));
  }

  getBestAsk(): number | null {
    if (this.asks.size === 0) return null;
    return Math.min(...Array.from(this.asks.keys()));
  }

  getSpread(): number | null {
    const bestBid = this.getBestBid();
    const bestAsk = this.getBestAsk();
    
    if (bestBid === null || bestAsk === null) return null;
    return bestAsk - bestBid;
  }

  getBidLevels(): PriceLevel[] {
    const levels: PriceLevel[] = [];
    
    // Sort bids descending (highest price first)
    const sortedPrices = Array.from(this.bids.keys()).sort((a, b) => b - a);
    
    for (const price of sortedPrices) {
      const orders = this.bids.get(price)!;
      const quantity = orders.reduce((sum, o) => sum + (o.quantity - o.filledQuantity), 0);
      
      if (quantity > 0) {
        levels.push({
          price,
          quantity,
          orderCount: orders.length,
        });
      }
    }
    
    return levels;
  }

  getAskLevels(): PriceLevel[] {
    const levels: PriceLevel[] = [];
    
    // Sort asks ascending (lowest price first)
    const sortedPrices = Array.from(this.asks.keys()).sort((a, b) => a - b);
    
    for (const price of sortedPrices) {
      const orders = this.asks.get(price)!;
      const quantity = orders.reduce((sum, o) => sum + (o.quantity - o.filledQuantity), 0);
      
      if (quantity > 0) {
        levels.push({
          price,
          quantity,
          orderCount: orders.length,
        });
      }
    }
    
    return levels;
  }

  getOrdersAtPrice(side: OrderSide, price: number): Order[] {
    const book = side === OrderSide.BUY ? this.bids : this.asks;
    return book.get(price) || [];
  }

  clear(): void {
    this.bids.clear();
    this.asks.clear();
    this.lastUpdateTime = new Date();
  }

  toJSON() {
    return {
      marketId: this.marketId,
      outcomeId: this.outcomeId,
      bids: this.getBidLevels(),
      asks: this.getAskLevels(),
      lastTradePrice: this.lastTradePrice,
      lastUpdateTime: this.lastUpdateTime,
    };
  }
}

