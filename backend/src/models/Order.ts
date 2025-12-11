import { query } from '../config/database';
import { Order, OrderStatus, UUID } from '@predixt/shared';
import { PoolClient } from 'pg';

export class OrderModel {
  static async create(order: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>): Promise<Order> {
    const result = await query<Order>(
      `INSERT INTO orders (user_id, market_id, outcome_id, side, order_type, price, quantity, filled_quantity, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, user_id as "userId", market_id as "marketId", outcome_id as "outcomeId",
                 side, order_type as "orderType", price, quantity, filled_quantity as "filledQuantity",
                 status, created_at as "createdAt", updated_at as "updatedAt", expires_at as "expiresAt"`,
      [
        order.userId,
        order.marketId,
        order.outcomeId,
        order.side,
        order.orderType,
        order.price,
        order.quantity,
        order.filledQuantity,
        order.status,
      ]
    );
    return result.rows[0];
  }

  static async findById(id: UUID): Promise<Order | null> {
    const result = await query<Order>(
      `SELECT id, user_id as "userId", market_id as "marketId", outcome_id as "outcomeId",
              side, order_type as "orderType", price, quantity, filled_quantity as "filledQuantity",
              status, created_at as "createdAt", updated_at as "updatedAt", expires_at as "expiresAt"
       FROM orders WHERE id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async findByUserId(userId: UUID): Promise<Order[]> {
    const result = await query<Order>(
      `SELECT id, user_id as "userId", market_id as "marketId", outcome_id as "outcomeId",
              side, order_type as "orderType", price, quantity, filled_quantity as "filledQuantity",
              status, created_at as "createdAt", updated_at as "updatedAt", expires_at as "expiresAt"
       FROM orders
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );
    return result.rows;
  }

  static async findOpenOrdersByOutcome(
    marketId: UUID,
    outcomeId: UUID,
    side: 'BUY' | 'SELL'
  ): Promise<Order[]> {
    const result = await query<Order>(
      `SELECT id, user_id as "userId", market_id as "marketId", outcome_id as "outcomeId",
              side, order_type as "orderType", price, quantity, filled_quantity as "filledQuantity",
              status, created_at as "createdAt", updated_at as "updatedAt", expires_at as "expiresAt"
       FROM orders
       WHERE market_id = $1 AND outcome_id = $2 AND side = $3 AND status IN ('OPEN', 'PARTIAL')
       ORDER BY ${side === 'BUY' ? 'price DESC' : 'price ASC'}, created_at ASC`,
      [marketId, outcomeId, side]
    );
    return result.rows;
  }

  static async updateStatus(
    id: UUID,
    status: OrderStatus,
    filledQuantity: number,
    client?: PoolClient
  ): Promise<Order> {
    const executor = client || { query };
    const result = await executor.query(
      `UPDATE orders
       SET status = $1, filled_quantity = $2
       WHERE id = $3
       RETURNING id, user_id as "userId", market_id as "marketId", outcome_id as "outcomeId",
                 side, order_type as "orderType", price, quantity, filled_quantity as "filledQuantity",
                 status, created_at as "createdAt", updated_at as "updatedAt", expires_at as "expiresAt"`,
      [status, filledQuantity, id]
    );
    return result.rows[0];
  }

  static async cancel(id: UUID, userId: UUID): Promise<Order> {
    const result = await query<Order>(
      `UPDATE orders
       SET status = 'CANCELLED'
       WHERE id = $1 AND user_id = $2 AND status IN ('OPEN', 'PARTIAL')
       RETURNING id, user_id as "userId", market_id as "marketId", outcome_id as "outcomeId",
                 side, order_type as "orderType", price, quantity, filled_quantity as "filledQuantity",
                 status, created_at as "createdAt", updated_at as "updatedAt", expires_at as "expiresAt"`,
      [id, userId]
    );
    
    if (result.rows.length === 0) {
      throw new Error('Order not found or cannot be cancelled');
    }
    
    return result.rows[0];
  }
}

