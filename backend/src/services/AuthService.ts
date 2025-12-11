import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import { UserModel } from '../models/User';
import { WalletModel } from '../models/Wallet';
import { config } from '../config/config';
import { transaction } from '../config/database';
import { User } from '@predixt/shared';

export interface TokenPayload {
  userId: string;
  email: string;
  username: string;
}

export class AuthService {
  static async register(
    username: string,
    email: string,
    password: string
  ): Promise<{ user: User; token: string }> {
    // Check if user already exists
    const existingEmail = await UserModel.findByEmail(email);
    if (existingEmail) {
      throw new Error('Email already registered');
    }

    const existingUsername = await UserModel.findByUsername(username);
    if (existingUsername) {
      throw new Error('Username already taken');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user and wallet in transaction
    const result = await transaction(async (client) => {
      const userResult = await client.query(
        `INSERT INTO users (username, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, username, email, created_at as "createdAt",
                   updated_at as "updatedAt", status`,
        [username, email, passwordHash]
      );
      const user = userResult.rows[0];

      // Create wallet
      await client.query(
        `INSERT INTO wallets (user_id, balance, locked_balance)
         VALUES ($1, 0, 0)`,
        [user.id]
      );

      return user;
    });

    // Generate JWT token
    const token = this.generateToken(result);

    return { user: result, token };
  }

  static async login(
    email: string,
    password: string
  ): Promise<{ user: User; token: string }> {
    // Find user
    const user = await UserModel.findByEmail(email);
    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Check if account is active
    if (user.status !== 'ACTIVE') {
      throw new Error('Account is not active');
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      throw new Error('Invalid credentials');
    }

    // Generate token
    const token = this.generateToken(user);

    // Remove password hash from response
    const { password_hash, ...userWithoutPassword } = user;

    return { user: userWithoutPassword as User, token };
  }

  static generateToken(user: User | (User & { password_hash: string })): string {
    const payload: TokenPayload = {
      userId: user.id,
      email: user.email,
      username: user.username,
    };

    return jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });
  }

  static verifyToken(token: string): TokenPayload {
    try {
      return jwt.verify(token, config.jwt.secret) as TokenPayload;
    } catch (error) {
      throw new Error('Invalid token');
    }
  }
}

