import { Order, Trade, PlaceOrderRequest, PlaceOrderResponse, UUID, OrderStatus } from '@predixt/shared';
import { OrderModel } from '../models/Order';
import { TradeModel } from '../models/Trade';
import { WalletModel } from '../models/Wallet';
import { PositionModel } from '../models/Position';
import { MarketModel, OutcomeModel } from '../models/Market';
import { transaction } from '../config/database';
import { orderBookManager } from '../trading/OrderBookManager';
import { MatchingEngine } from '../trading/MatchingEngine';
import { v4 as uuidv4 } from 'uuid';

export class TradingService {
  /**
   * Places an order and attempts to match it
   */
  static async placeOrder(
    userId: UUID,
    request: PlaceOrderRequest
  ): Promise<PlaceOrderResponse> {
    // Validate market is open
    const market = await MarketModel.findById(request.marketId);
    if (!market || market.status !== 'OPEN') {
      throw new Error('Market is not open for trading');
    }

    // Validate outcome exists
    const outcome = await OutcomeModel.findById(request.outcomeId);
    if (!outcome || outcome.marketId !== request.marketId) {
      throw new Error('Invalid outcome for this market');
    }

    // Create order object
    const order: Order = {
      id: uuidv4(),
      userId,
      marketId: request.marketId,
      outcomeId: request.outcomeId,
      side: request.side,
      orderType: request.orderType,
      price: request.price,
      quantity: request.quantity,
      filledQuantity: 0,
      status: OrderStatus.OPEN,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Validate order
    const validation = MatchingEngine.validateOrder(order);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Calculate and lock required funds
    const requiredFunds = MatchingEngine.calculateRequiredFunds(order);
    
    if (requiredFunds > 0) {
      const wallet = await WalletModel.findByUserId(userId);
      if (!wallet || wallet.balance < requiredFunds) {
        throw new Error('Insufficient balance');
      }
    }

    // Execute in transaction
    const result = await transaction(async (client) => {
      // Lock funds if buying
      if (requiredFunds > 0) {
        await WalletModel.lockBalance(userId, requiredFunds, client);
      }

      // Save order to database
      const createdOrder = await OrderModel.create(order);

      // Get order book and attempt matching
      const orderBook = orderBookManager.getOrderBook(request.marketId, request.outcomeId);
      const matchResult = MatchingEngine.match(createdOrder, orderBook);

      // Process trades
      const trades: Trade[] = [];
      for (const trade of matchResult.trades) {
        // Save trade
        const savedTrade = await TradeModel.create(trade, client);
        trades.push(savedTrade);

        // Update positions
        await this.updatePositionsForTrade(savedTrade, client);

        // Update wallets
        await this.updateWalletsForTrade(savedTrade, client);

        // Update matched order status
        const matchedOrderId =
          trade.buyerId === userId ? trade.sellerOrderId : trade.buyerOrderId;
        const matchedOrder = await OrderModel.findById(matchedOrderId);
        
        if (matchedOrder) {
          const newFilledQty = matchedOrder.filledQuantity + trade.quantity;
          const newStatus =
            newFilledQty >= matchedOrder.quantity ? OrderStatus.FILLED : OrderStatus.PARTIAL;
          
          await OrderModel.updateStatus(matchedOrderId, newStatus, newFilledQty, client);
          
          // Update order book
          const updatedMatchedOrder = await OrderModel.findById(matchedOrderId);
          if (updatedMatchedOrder) {
            orderBook.updateOrder(updatedMatchedOrder);
          }
        }
      }

      // Update our order status
      const finalOrder = await OrderModel.updateStatus(
        createdOrder.id,
        matchResult.updatedOrder.status,
        matchResult.updatedOrder.filledQuantity,
        client
      );

      // Add to order book if not fully filled
      if (finalOrder.status === OrderStatus.OPEN || finalOrder.status === OrderStatus.PARTIAL) {
        orderBook.addOrder(finalOrder);
      }

      // Release unused locked funds
      if (requiredFunds > 0 && finalOrder.filledQuantity < finalOrder.quantity) {
        const usedFunds = (finalOrder.price * finalOrder.filledQuantity) * 1.02; // Include fees
        const unusedFunds = requiredFunds - usedFunds;
        
        if (unusedFunds > 0) {
          await WalletModel.unlockBalance(userId, unusedFunds, client);
        }
      }

      // Update last trade price
      if (trades.length > 0) {
        orderBook.lastTradePrice = trades[trades.length - 1].price;
        
        // Update outcome current price
        await OutcomeModel.updatePrice(request.outcomeId, trades[trades.length - 1].price);
      }

      return { order: finalOrder, trades };
    });

    return result;
  }

  /**
   * Cancels an open order
   */
  static async cancelOrder(userId: UUID, orderId: UUID): Promise<Order> {
    return await transaction(async (client) => {
      // Get order
      const order = await OrderModel.findById(orderId);
      
      if (!order) {
        throw new Error('Order not found');
      }
      
      if (order.userId !== userId) {
        throw new Error('Unauthorized');
      }
      
      if (order.status !== OrderStatus.OPEN && order.status !== OrderStatus.PARTIAL) {
        throw new Error('Order cannot be cancelled');
      }

      // Cancel order
      const cancelledOrder = await OrderModel.cancel(orderId, userId);

      // Release locked funds if buy order
      if (order.side === 'BUY') {
        const remainingQty = order.quantity - order.filledQuantity;
        const lockedFunds = (order.price * remainingQty) * 1.02; // Include fees
        
        if (lockedFunds > 0) {
          await WalletModel.unlockBalance(userId, lockedFunds, client);
        }
      }

      // Remove from order book
      const orderBook = orderBookManager.getOrderBook(order.marketId, order.outcomeId);
      orderBook.removeOrder(orderId, order.side, order.price);

      return cancelledOrder;
    });
  }

  /**
   * Gets order book for a market/outcome
   */
  static async getOrderBook(marketId: UUID, outcomeId: UUID) {
    const orderBook = orderBookManager.getOrderBook(marketId, outcomeId);
    return orderBook.toJSON();
  }

  /**
   * Updates positions for a trade
   */
  private static async updatePositionsForTrade(trade: Trade, client: any): Promise<void> {
    // Update buyer position (adding shares)
    await PositionModel.upsert(
      trade.buyerId,
      trade.marketId,
      trade.outcomeId,
      trade.quantity,
      trade.price,
      client
    );

    // Update seller position (removing shares)
    await PositionModel.upsert(
      trade.sellerId,
      trade.marketId,
      trade.outcomeId,
      -trade.quantity,
      -trade.price,
      client
    );
  }

  /**
   * Updates wallets for a trade
   */
  private static async updateWalletsForTrade(trade: Trade, client: any): Promise<void> {
    const tradeValue = trade.price * trade.quantity;
    
    // Buyer: release locked funds
    await WalletModel.releaseLockedBalance(trade.buyerId, tradeValue + trade.buyerFee, client);
    
    // Seller: credit funds (value - fee)
    await WalletModel.updateBalance(trade.sellerId, tradeValue - trade.sellerFee, client);
  }
}

