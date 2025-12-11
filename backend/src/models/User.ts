import { query } from '../config/database';
import { User, UUID } from '@predixt/shared';

export class UserModel {
  static async create(
    username: string,
    email: string,
    passwordHash: string
  ): Promise<User> {
    const result = await query<User>(
      `INSERT INTO users (username, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, username, email, created_at as "createdAt", 
                 updated_at as "updatedAt", status`,
      [username, email, passwordHash]
    );
    return result.rows[0];
  }

  static async findById(id: UUID): Promise<User | null> {
    const result = await query<User>(
      `SELECT id, username, email, created_at as "createdAt",
              updated_at as "updatedAt", status
       FROM users WHERE id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async findByEmail(email: string): Promise<(User & { password_hash: string }) | null> {
    const result = await query<User & { password_hash: string }>(
      `SELECT id, username, email, password_hash, created_at as "createdAt",
              updated_at as "updatedAt", status
       FROM users WHERE email = $1`,
      [email]
    );
    return result.rows[0] || null;
  }

  static async findByUsername(username: string): Promise<User | null> {
    const result = await query<User>(
      `SELECT id, username, email, created_at as "createdAt",
              updated_at as "updatedAt", status
       FROM users WHERE username = $1`,
      [username]
    );
    return result.rows[0] || null;
  }

  static async update(id: UUID, updates: Partial<User>): Promise<User> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (updates.username) {
      fields.push(`username = $${paramCount++}`);
      values.push(updates.username);
    }
    if (updates.email) {
      fields.push(`email = $${paramCount++}`);
      values.push(updates.email);
    }
    if (updates.status) {
      fields.push(`status = $${paramCount++}`);
      values.push(updates.status);
    }

    values.push(id);

    const result = await query<User>(
      `UPDATE users SET ${fields.join(', ')}
       WHERE id = $${paramCount}
       RETURNING id, username, email, created_at as "createdAt",
                 updated_at as "updatedAt", status`,
      values
    );

    return result.rows[0];
  }
}

