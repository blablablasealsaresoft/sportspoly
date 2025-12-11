import { query } from '../config/database';
import { Trade, UUID } from '@predixt/shared';
import { PoolClient } from 'pg';

export class TradeModel {
  static async create(trade: Omit<Trade, 'id' | 'executedAt'>, client?: PoolClient): Promise<Trade> {
    const executor = client || { query };
    const result = await executor.query(
      `INSERT INTO trades (market_id, outcome_id, buyer_id, seller_id, buyer_order_id, seller_order_id, price, quantity, buyer_fee, seller_fee)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, market_id as "marketId", outcome_id as "outcomeId",
                 buyer_id as "buyerId", seller_id as "sellerId",
                 buyer_order_id as "buyerOrderId", seller_order_id as "sellerOrderId",
                 price, quantity, buyer_fee as "buyerFee", seller_fee as "sellerFee",
                 executed_at as "executedAt"`,
      [
        trade.marketId,
        trade.outcomeId,
        trade.buyerId,
        trade.sellerId,
        trade.buyerOrderId,
        trade.sellerOrderId,
        trade.price,
        trade.quantity,
        trade.buyerFee,
        trade.sellerFee,
      ]
    );
    return result.rows[0];
  }

  static async findByMarketId(marketId: UUID, limit: number = 50): Promise<Trade[]> {
    const result = await query<Trade>(
      `SELECT id, market_id as "marketId", outcome_id as "outcomeId",
              buyer_id as "buyerId", seller_id as "sellerId",
              buyer_order_id as "buyerOrderId", seller_order_id as "sellerOrderId",
              price, quantity, buyer_fee as "buyerFee", seller_fee as "sellerFee",
              executed_at as "executedAt"
       FROM trades
       WHERE market_id = $1
       ORDER BY executed_at DESC
       LIMIT $2`,
      [marketId, limit]
    );
    return result.rows;
  }

  static async findByUserId(userId: UUID, limit: number = 50): Promise<Trade[]> {
    const result = await query<Trade>(
      `SELECT id, market_id as "marketId", outcome_id as "outcomeId",
              buyer_id as "buyerId", seller_id as "sellerId",
              buyer_order_id as "buyerOrderId", seller_order_id as "sellerOrderId",
              price, quantity, buyer_fee as "buyerFee", seller_fee as "sellerFee",
              executed_at as "executedAt"
       FROM trades
       WHERE buyer_id = $1 OR seller_id = $1
       ORDER BY executed_at DESC
       LIMIT $2`,
      [userId, limit]
    );
    return result.rows;
  }
}

