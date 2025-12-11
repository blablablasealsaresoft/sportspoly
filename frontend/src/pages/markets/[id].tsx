import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Link from 'next/link';
import { Market, OrderBook as OrderBookType, Outcome, Wallet } from '@predixt/shared';
import { marketsAPI, ordersAPI, usersAPI } from '../../services/api';
import { wsService } from '../../services/websocket';
import { useAuth } from '../../hooks/useAuth';
import OrderBook from '../../components/OrderBook';
import TradeForm from '../../components/TradeForm';

export default function MarketPage() {
  const router = useRouter();
  const { id } = router.query;
  const { isAuthenticated } = useAuth();

  const [market, setMarket] = useState<Market | null>(null);
  const [selectedOutcome, setSelectedOutcome] = useState<Outcome | null>(null);
  const [orderBook, setOrderBook] = useState<OrderBookType | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadMarket();
      if (isAuthenticated) {
        loadWallet();
      }
    }
  }, [id, isAuthenticated]);

  useEffect(() => {
    if (selectedOutcome) {
      loadOrderBook();
      
      // Subscribe to WebSocket updates
      if (isAuthenticated) {
        wsService.subscribe('market', market?.id);
        
        const unsubscribe = wsService.onMessage((message) => {
          if (message.type === 'orderbook_update' && message.outcomeId === selectedOutcome.id) {
            setOrderBook({
              marketId: message.marketId,
              outcomeId: message.outcomeId,
              bids: message.bids.map(([price, quantity]: [number, number]) => ({
                price,
                quantity,
                orderCount: 1,
              })),
              asks: message.asks.map(([price, quantity]: [number, number]) => ({
                price,
                quantity,
                orderCount: 1,
              })),
              lastUpdateTime: new Date(message.timestamp),
            });
          }
        });

        return () => {
          unsubscribe();
          if (market?.id) {
            wsService.unsubscribe('market', market.id);
          }
        };
      }
    }
  }, [selectedOutcome, market?.id, isAuthenticated]);

  const loadMarket = async () => {
    try {
      const response = await marketsAPI.getById(id as string);
      setMarket(response.data);
      
      if (response.data.outcomes && response.data.outcomes.length > 0) {
        setSelectedOutcome(response.data.outcomes[0]);
      }
    } catch (error) {
      console.error('Error loading market:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadOrderBook = async () => {
    if (!market || !selectedOutcome) return;

    try {
      const response = await marketsAPI.getOrderBook(market.id, selectedOutcome.id);
      setOrderBook(response.data);
    } catch (error) {
      console.error('Error loading order book:', error);
    }
  };

  const loadWallet = async () => {
    try {
      const response = await usersAPI.getWallet();
      setWallet(response.data);
    } catch (error) {
      console.error('Error loading wallet:', error);
    }
  };

  const handlePlaceOrder = async (order: any) => {
    try {
      await ordersAPI.place({
        marketId: market!.id,
        ...order,
      });
      
      // Reload order book and wallet
      loadOrderBook();
      loadWallet();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to place order');
      throw error;
    }
  };

  const handlePriceClick = (price: number, side: 'BUY' | 'SELL') => {
    // This would pre-fill the trade form with clicked price
    console.log('Price clicked:', price, side);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (!market) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Market not found</h2>
          <Link href="/markets" className="text-primary-500 hover:text-primary-400">
            Back to markets
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{market.title} - PREDIXT</title>
      </Head>

      <div className="min-h-screen bg-gray-900 text-white">
        {/* Header */}
        <header className="bg-gray-800 border-b border-gray-700">
          <div className="container mx-auto px-4 py-4">
            <Link href="/" className="text-2xl font-bold text-primary-500">
              PREDIXT
            </Link>
          </div>
        </header>

        <div className="container mx-auto px-4 py-8">
          {/* Market Info */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm bg-primary-600 px-2 py-1 rounded">{market.sport}</span>
              <span className="text-sm text-gray-400">
                {new Date(market.eventDate).toLocaleString()}
              </span>
            </div>
            <h1 className="text-3xl font-bold mb-2">{market.title}</h1>
            <p className="text-gray-400">{market.description}</p>
          </div>

          {/* Outcome Selector */}
          <div className="flex gap-2 mb-6 overflow-x-auto">
            {market.outcomes?.map((outcome) => (
              <button
                key={outcome.id}
                onClick={() => setSelectedOutcome(outcome)}
                className={`px-4 py-2 rounded-lg font-semibold whitespace-nowrap ${
                  selectedOutcome?.id === outcome.id
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                }`}
              >
                {outcome.name} ({(outcome.currentPrice * 100).toFixed(1)}%)
              </button>
            ))}
          </div>

          {/* Trading Interface */}
          {selectedOutcome && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Order Book */}
              <div className="lg:col-span-2">
                {orderBook ? (
                  <OrderBook
                    bids={orderBook.bids}
                    asks={orderBook.asks}
                    onPriceClick={handlePriceClick}
                  />
                ) : (
                  <div className="bg-gray-800 rounded-lg p-4 text-center text-gray-400">
                    Loading order book...
                  </div>
                )}
              </div>

              {/* Trade Form */}
              <div>
                {isAuthenticated && wallet ? (
                  <TradeForm
                    outcomeId={selectedOutcome.id}
                    outcomeName={selectedOutcome.name}
                    currentPrice={selectedOutcome.currentPrice}
                    balance={wallet.balance}
                    onSubmit={handlePlaceOrder}
                  />
                ) : (
                  <div className="bg-gray-800 rounded-lg p-6 text-center">
                    <p className="text-gray-400 mb-4">
                      Please sign in to trade
                    </p>
                    <Link
                      href="/login"
                      className="inline-block bg-primary-600 hover:bg-primary-700 px-6 py-2 rounded font-semibold"
                    >
                      Sign In
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

