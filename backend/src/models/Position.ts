import { query } from '../config/database';
import { Position, UUID } from '@predixt/shared';
import { PoolClient } from 'pg';

export class PositionModel {
  static async findByUserId(userId: UUID): Promise<Position[]> {
    const result = await query<Position>(
      `SELECT id, user_id as "userId", market_id as "marketId", outcome_id as "outcomeId",
              quantity, average_price as "averagePrice", total_cost as "totalCost",
              realized_pnl as "realizedPnl", created_at as "createdAt", updated_at as "updatedAt"
       FROM positions
       WHERE user_id = $1 AND quantity > 0`,
      [userId]
    );
    return result.rows;
  }

  static async findByUserAndOutcome(
    userId: UUID,
    marketId: UUID,
    outcomeId: UUID
  ): Promise<Position | null> {
    const result = await query<Position>(
      `SELECT id, user_id as "userId", market_id as "marketId", outcome_id as "outcomeId",
              quantity, average_price as "averagePrice", total_cost as "totalCost",
              realized_pnl as "realizedPnl", created_at as "createdAt", updated_at as "updatedAt"
       FROM positions
       WHERE user_id = $1 AND market_id = $2 AND outcome_id = $3`,
      [userId, marketId, outcomeId]
    );
    return result.rows[0] || null;
  }

  static async upsert(
    userId: UUID,
    marketId: UUID,
    outcomeId: UUID,
    quantityDelta: number,
    priceDelta: number,
    client?: PoolClient
  ): Promise<Position> {
    const executor = client || { query };
    
    const result = await executor.query(
      `INSERT INTO positions (user_id, market_id, outcome_id, quantity, average_price, total_cost)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (user_id, market_id, outcome_id)
       DO UPDATE SET
         quantity = positions.quantity + $4,
         total_cost = positions.total_cost + $6,
         average_price = CASE
           WHEN positions.quantity + $4 = 0 THEN 0
           ELSE (positions.total_cost + $6) / (positions.quantity + $4)
         END
       RETURNING id, user_id as "userId", market_id as "marketId", outcome_id as "outcomeId",
                 quantity, average_price as "averagePrice", total_cost as "totalCost",
                 realized_pnl as "realizedPnl", created_at as "createdAt", updated_at as "updatedAt"`,
      [userId, marketId, outcomeId, quantityDelta, priceDelta, priceDelta * quantityDelta]
    );
    
    return result.rows[0];
  }
}

