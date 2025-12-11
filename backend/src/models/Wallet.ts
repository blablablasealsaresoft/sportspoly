import { query } from '../config/database';
import { Wallet, UUID } from '@predixt/shared';
import { PoolClient } from 'pg';

export class WalletModel {
  static async create(userId: UUID): Promise<Wallet> {
    const result = await query<Wallet>(
      `INSERT INTO wallets (user_id, balance, locked_balance)
       VALUES ($1, 0, 0)
       RETURNING id, user_id as "userId", balance, locked_balance as "lockedBalance",
                 currency, created_at as "createdAt", updated_at as "updatedAt"`,
      [userId]
    );
    return result.rows[0];
  }

  static async findByUserId(userId: UUID): Promise<Wallet | null> {
    const result = await query<Wallet>(
      `SELECT id, user_id as "userId", balance, locked_balance as "lockedBalance",
              currency, created_at as "createdAt", updated_at as "updatedAt"
       FROM wallets WHERE user_id = $1`,
      [userId]
    );
    return result.rows[0] || null;
  }

  static async updateBalance(
    userId: UUID,
    amount: number,
    client?: PoolClient
  ): Promise<Wallet> {
    const executor = client || { query };
    const result = await executor.query(
      `UPDATE wallets
       SET balance = balance + $1
       WHERE user_id = $2
       RETURNING id, user_id as "userId", balance, locked_balance as "lockedBalance",
                 currency, created_at as "createdAt", updated_at as "updatedAt"`,
      [amount, userId]
    );
    return result.rows[0];
  }

  static async lockBalance(
    userId: UUID,
    amount: number,
    client?: PoolClient
  ): Promise<Wallet> {
    const executor = client || { query };
    const result = await executor.query(
      `UPDATE wallets
       SET balance = balance - $1,
           locked_balance = locked_balance + $1
       WHERE user_id = $2 AND balance >= $1
       RETURNING id, user_id as "userId", balance, locked_balance as "lockedBalance",
                 currency, created_at as "createdAt", updated_at as "updatedAt"`,
      [amount, userId]
    );
    
    if (result.rows.length === 0) {
      throw new Error('Insufficient balance');
    }
    
    return result.rows[0];
  }

  static async unlockBalance(
    userId: UUID,
    amount: number,
    client?: PoolClient
  ): Promise<Wallet> {
    const executor = client || { query };
    const result = await executor.query(
      `UPDATE wallets
       SET balance = balance + $1,
           locked_balance = locked_balance - $1
       WHERE user_id = $2 AND locked_balance >= $1
       RETURNING id, user_id as "userId", balance, locked_balance as "lockedBalance",
                 currency, created_at as "createdAt", updated_at as "updatedAt"`,
      [amount, userId]
    );
    
    if (result.rows.length === 0) {
      throw new Error('Insufficient locked balance');
    }
    
    return result.rows[0];
  }

  static async releaseLockedBalance(
    userId: UUID,
    amount: number,
    client?: PoolClient
  ): Promise<Wallet> {
    const executor = client || { query };
    const result = await executor.query(
      `UPDATE wallets
       SET locked_balance = locked_balance - $1
       WHERE user_id = $2 AND locked_balance >= $1
       RETURNING id, user_id as "userId", balance, locked_balance as "lockedBalance",
                 currency, created_at as "createdAt", updated_at as "updatedAt"`,
      [amount, userId]
    );
    
    if (result.rows.length === 0) {
      throw new Error('Insufficient locked balance');
    }
    
    return result.rows[0];
  }
}

