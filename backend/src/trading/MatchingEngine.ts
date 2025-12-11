import { Order, Trade, OrderSide, OrderType, OrderStatus, UUID } from '@predixt/shared';
import { OrderBook } from './OrderBook';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config/config';

export interface MatchResult {
  trades: Omit<Trade, 'id' | 'executedAt'>[];
  updatedOrder: Order;
}

export class MatchingEngine {
  /**
   * Attempts to match an order against the order book
   * Returns array of trades generated and updated order
   */
  static match(order: Order, orderBook: OrderBook): MatchResult {
    const trades: Omit<Trade, 'id' | 'executedAt'>[] = [];
    
    if (order.orderType === OrderType.MARKET) {
      return this.matchMarketOrder(order, orderBook);
    } else {
      return this.matchLimitOrder(order, orderBook);
    }
  }

  private static matchMarketOrder(order: Order, orderBook: OrderBook): MatchResult {
    const trades: Omit<Trade, 'id' | 'executedAt'>[] = [];
    const updatedOrder = { ...order };
    
    // Get opposite side of the book
    const levels = order.side === OrderSide.BUY
      ? orderBook.getAskLevels()
      : orderBook.getBidLevels();
    
    for (const level of levels) {
      if (updatedOrder.filledQuantity >= updatedOrder.quantity) break;
      
      const ordersAtLevel = orderBook.getOrdersAtPrice(
        order.side === OrderSide.BUY ? OrderSide.SELL : OrderSide.BUY,
        level.price
      );
      
      for (const matchOrder of ordersAtLevel) {
        if (updatedOrder.filledQuantity >= updatedOrder.quantity) break;
        
        const remainingQuantity = updatedOrder.quantity - updatedOrder.filledQuantity;
        const matchAvailable = matchOrder.quantity - matchOrder.filledQuantity;
        const tradeQuantity = Math.min(remainingQuantity, matchAvailable);
        
        if (tradeQuantity > 0) {
          const trade = this.createTrade(
            order,
            matchOrder,
            level.price,
            tradeQuantity
          );
          
          trades.push(trade);
          updatedOrder.filledQuantity += tradeQuantity;
        }
      }
    }
    
    // Update order status
    if (updatedOrder.filledQuantity === 0) {
      updatedOrder.status = OrderStatus.OPEN;
    } else if (updatedOrder.filledQuantity < updatedOrder.quantity) {
      updatedOrder.status = OrderStatus.PARTIAL;
    } else {
      updatedOrder.status = OrderStatus.FILLED;
    }
    
    return { trades, updatedOrder };
  }

  private static matchLimitOrder(order: Order, orderBook: OrderBook): MatchResult {
    const trades: Omit<Trade, 'id' | 'executedAt'>[] = [];
    const updatedOrder = { ...order };
    
    // Get opposite side of the book
    const levels = order.side === OrderSide.BUY
      ? orderBook.getAskLevels()
      : orderBook.getBidLevels();
    
    for (const level of levels) {
      // Check if price is acceptable
      const priceAcceptable = order.side === OrderSide.BUY
        ? level.price <= order.price
        : level.price >= order.price;
      
      if (!priceAcceptable) break;
      if (updatedOrder.filledQuantity >= updatedOrder.quantity) break;
      
      const ordersAtLevel = orderBook.getOrdersAtPrice(
        order.side === OrderSide.BUY ? OrderSide.SELL : OrderSide.BUY,
        level.price
      );
      
      for (const matchOrder of ordersAtLevel) {
        if (updatedOrder.filledQuantity >= updatedOrder.quantity) break;
        
        // Don't match with own orders
        if (matchOrder.userId === order.userId) continue;
        
        const remainingQuantity = updatedOrder.quantity - updatedOrder.filledQuantity;
        const matchAvailable = matchOrder.quantity - matchOrder.filledQuantity;
        const tradeQuantity = Math.min(remainingQuantity, matchAvailable);
        
        if (tradeQuantity > 0) {
          const trade = this.createTrade(
            order,
            matchOrder,
            level.price,
            tradeQuantity
          );
          
          trades.push(trade);
          updatedOrder.filledQuantity += tradeQuantity;
        }
      }
    }
    
    // Update order status
    if (updatedOrder.filledQuantity === 0) {
      updatedOrder.status = OrderStatus.OPEN;
    } else if (updatedOrder.filledQuantity < updatedOrder.quantity) {
      updatedOrder.status = OrderStatus.PARTIAL;
    } else {
      updatedOrder.status = OrderStatus.FILLED;
    }
    
    return { trades, updatedOrder };
  }

  private static createTrade(
    takerOrder: Order,
    makerOrder: Order,
    price: number,
    quantity: number
  ): Omit<Trade, 'id' | 'executedAt'> {
    const feeRate = config.trading.feeRate;
    const tradeValue = price * quantity;
    const fee = tradeValue * feeRate;
    
    const buyerId = takerOrder.side === OrderSide.BUY ? takerOrder.userId : makerOrder.userId;
    const sellerId = takerOrder.side === OrderSide.SELL ? takerOrder.userId : makerOrder.userId;
    const buyerOrderId = takerOrder.side === OrderSide.BUY ? takerOrder.id : makerOrder.id;
    const sellerOrderId = takerOrder.side === OrderSide.SELL ? takerOrder.id : makerOrder.id;
    
    return {
      marketId: takerOrder.marketId,
      outcomeId: takerOrder.outcomeId,
      buyerId,
      sellerId,
      buyerOrderId,
      sellerOrderId,
      price,
      quantity,
      buyerFee: fee / 2,
      sellerFee: fee / 2,
    };
  }

  /**
   * Calculates the required funds to place an order
   */
  static calculateRequiredFunds(order: Order): number {
    if (order.side === OrderSide.BUY) {
      // Buying shares: need price * quantity + fees
      const cost = order.price * order.quantity;
      const fee = cost * config.trading.feeRate;
      return cost + fee;
    } else {
      // Selling shares: need to own the shares (checked separately)
      // Fees deducted from proceeds
      return 0;
    }
  }

  /**
   * Validates an order before processing
   */
  static validateOrder(order: Order): { valid: boolean; error?: string } {
    if (order.quantity < config.trading.minOrderSize) {
      return { valid: false, error: `Minimum order size is ${config.trading.minOrderSize}` };
    }
    
    if (order.quantity > config.trading.maxOrderSize) {
      return { valid: false, error: `Maximum order size is ${config.trading.maxOrderSize}` };
    }
    
    if (order.price < config.trading.minPrice || order.price > config.trading.maxPrice) {
      return {
        valid: false,
        error: `Price must be between ${config.trading.minPrice} and ${config.trading.maxPrice}`,
      };
    }
    
    return { valid: true };
  }
}

