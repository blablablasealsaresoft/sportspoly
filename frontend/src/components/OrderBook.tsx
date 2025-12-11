import { PriceLevel } from '@predixt/shared';

interface OrderBookProps {
  bids: PriceLevel[];
  asks: PriceLevel[];
  onPriceClick: (price: number, side: 'BUY' | 'SELL') => void;
}

export default function OrderBook({ bids, asks, onPriceClick }: OrderBookProps) {
  const maxQuantity = Math.max(
    ...bids.map(b => b.quantity),
    ...asks.map(a => a.quantity),
    1
  );

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <h3 className="text-lg font-semibold mb-4">Order Book</h3>

      <div className="grid grid-cols-3 gap-2 text-sm text-gray-400 mb-2">
        <div>Price</div>
        <div className="text-right">Quantity</div>
        <div className="text-right">Total</div>
      </div>

      {/* Asks (Sell orders) - highest first */}
      <div className="space-y-1 mb-4">
        {asks.slice(0, 10).reverse().map((level, i) => {
          const percentage = (level.quantity / maxQuantity) * 100;
          
          return (
            <div
              key={`ask-${i}`}
              className="relative cursor-pointer hover:bg-red-900/20 transition"
              onClick={() => onPriceClick(level.price, 'BUY')}
            >
              <div
                className="absolute inset-0 bg-red-500/10"
                style={{ width: `${percentage}%` }}
              />
              <div className="relative grid grid-cols-3 gap-2 text-sm py-1 px-2">
                <div className="text-red-400">${level.price.toFixed(3)}</div>
                <div className="text-right text-gray-300">{level.quantity}</div>
                <div className="text-right text-gray-400">
                  ${(level.price * level.quantity).toFixed(2)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Spread */}
      {bids.length > 0 && asks.length > 0 && (
        <div className="text-center py-2 border-y border-gray-700 mb-4">
          <span className="text-gray-400 text-sm">
            Spread: ${(asks[0].price - bids[0].price).toFixed(3)}
          </span>
        </div>
      )}

      {/* Bids (Buy orders) */}
      <div className="space-y-1">
        {bids.slice(0, 10).map((level, i) => {
          const percentage = (level.quantity / maxQuantity) * 100;
          
          return (
            <div
              key={`bid-${i}`}
              className="relative cursor-pointer hover:bg-green-900/20 transition"
              onClick={() => onPriceClick(level.price, 'SELL')}
            >
              <div
                className="absolute inset-0 bg-green-500/10"
                style={{ width: `${percentage}%` }}
              />
              <div className="relative grid grid-cols-3 gap-2 text-sm py-1 px-2">
                <div className="text-green-400">${level.price.toFixed(3)}</div>
                <div className="text-right text-gray-300">{level.quantity}</div>
                <div className="text-right text-gray-400">
                  ${(level.price * level.quantity).toFixed(2)}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

