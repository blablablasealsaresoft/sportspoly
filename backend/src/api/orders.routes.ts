import { Router, Response } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { TradingService } from '../services/TradingService';
import { OrderModel } from '../models/Order';
import { z } from 'zod';
import { OrderSide, OrderType } from '@predixt/shared';

const router = Router();

const PlaceOrderSchema = z.object({
  marketId: z.string().uuid(),
  outcomeId: z.string().uuid(),
  side: z.enum(['BUY', 'SELL']),
  orderType: z.enum(['LIMIT', 'MARKET']),
  price: z.number().min(0.01).max(0.99),
  quantity: z.number().int().positive(),
});

// Place order (authenticated)
router.post('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const data = PlaceOrderSchema.parse(req.body);
    const result = await TradingService.placeOrder(req.user!.userId, data);
    
    res.status(201).json(result);
  } catch (error: any) {
    res.status(400).json({
      error: 'Failed to place order',
      message: error.message,
    });
  }
});

// Get user's orders
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const orders = await OrderModel.findByUserId(req.user!.userId);
    res.json(orders);
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to fetch orders',
      message: error.message,
    });
  }
});

// Cancel order
router.delete('/:orderId', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const order = await TradingService.cancelOrder(req.user!.userId, req.params.orderId);
    res.json(order);
  } catch (error: any) {
    res.status(400).json({
      error: 'Failed to cancel order',
      message: error.message,
    });
  }
});

export default router;

