import { Router, Request, Response } from 'express';
import { MarketModel, OutcomeModel } from '../models/Market';
import { TradeModel } from '../models/Trade';
import { TradingService } from '../services/TradingService';

const router = Router();

// Get all markets
router.get('/', async (req: Request, res: Response) => {
  try {
    const status = req.query.status as any;
    const markets = await MarketModel.findAll(status);
    res.json(markets);
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to fetch markets',
      message: error.message,
    });
  }
});

// Get specific market
router.get('/:marketId', async (req: Request, res: Response) => {
  try {
    const market = await MarketModel.findById(req.params.marketId);
    
    if (!market) {
      res.status(404).json({ error: 'Market not found' });
      return;
    }
    
    res.json(market);
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to fetch market',
      message: error.message,
    });
  }
});

// Get market order book
router.get('/:marketId/outcomes/:outcomeId/orderbook', async (req: Request, res: Response) => {
  try {
    const orderBook = await TradingService.getOrderBook(
      req.params.marketId,
      req.params.outcomeId
    );
    
    res.json(orderBook);
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to fetch order book',
      message: error.message,
    });
  }
});

// Get market trades
router.get('/:marketId/trades', async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const trades = await TradeModel.findByMarketId(req.params.marketId, limit);
    
    res.json(trades);
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to fetch trades',
      message: error.message,
    });
  }
});

export default router;

