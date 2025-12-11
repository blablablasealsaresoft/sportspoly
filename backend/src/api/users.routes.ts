import { Router, Response } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { UserModel } from '../models/User';
import { WalletModel } from '../models/Wallet';
import { PositionModel } from '../models/Position';
import { TradeModel } from '../models/Trade';
import { z } from 'zod';

const router = Router();

const DepositSchema = z.object({
  amount: z.number().positive(),
});

// Get current user profile
router.get('/me', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const user = await UserModel.findById(req.user!.userId);
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    
    res.json(user);
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to fetch user',
      message: error.message,
    });
  }
});

// Get wallet/balance
router.get('/me/wallet', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const wallet = await WalletModel.findByUserId(req.user!.userId);
    
    if (!wallet) {
      res.status(404).json({ error: 'Wallet not found' });
      return;
    }
    
    res.json(wallet);
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to fetch wallet',
      message: error.message,
    });
  }
});

// Deposit funds (demo only - in production would integrate payment processor)
router.post('/me/deposit', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const data = DepositSchema.parse(req.body);
    const wallet = await WalletModel.updateBalance(req.user!.userId, data.amount);
    
    res.json(wallet);
  } catch (error: any) {
    res.status(400).json({
      error: 'Failed to deposit funds',
      message: error.message,
    });
  }
});

// Get positions
router.get('/me/positions', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const positions = await PositionModel.findByUserId(req.user!.userId);
    res.json(positions);
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to fetch positions',
      message: error.message,
    });
  }
});

// Get trade history
router.get('/me/trades', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const trades = await TradeModel.findByUserId(req.user!.userId, limit);
    res.json(trades);
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to fetch trades',
      message: error.message,
    });
  }
});

export default router;

