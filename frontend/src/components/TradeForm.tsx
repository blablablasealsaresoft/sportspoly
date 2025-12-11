import { useState, useEffect } from 'react';
import { OrderSide, OrderType } from '@predixt/shared';

interface TradeFormProps {
  outcomeId: string;
  outcomeName: string;
  currentPrice: number;
  balance: number;
  onSubmit: (order: {
    outcomeId: string;
    side: OrderSide;
    orderType: OrderType;
    price: number;
    quantity: number;
  }) => Promise<void>;
}

export default function TradeForm({
  outcomeId,
  outcomeName,
  currentPrice,
  balance,
  onSubmit,
}: TradeFormProps) {
  const [side, setSide] = useState<OrderSide>(OrderSide.BUY);
  const [orderType, setOrderType] = useState<OrderType>(OrderType.LIMIT);
  const [price, setPrice] = useState(currentPrice);
  const [quantity, setQuantity] = useState(10);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setPrice(currentPrice);
  }, [currentPrice]);

  const totalCost = side === OrderSide.BUY ? price * quantity : 0;
  const fee = totalCost * 0.02;
  const total = totalCost + fee;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await onSubmit({
        outcomeId,
        side,
        orderType,
        price: orderType === OrderType.MARKET ? currentPrice : price,
        quantity,
      });

      // Reset form
      setQuantity(10);
    } catch (error) {
      console.error('Error placing order:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-gray-800 rounded-lg p-6">
      <h3 className="text-lg font-semibold mb-4">Place Order</h3>
      
      <div className="mb-4">
        <div className="text-sm text-gray-400 mb-1">Trading</div>
        <div className="font-semibold">{outcomeName}</div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Side Selection */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSide(OrderSide.BUY)}
            className={`py-2 px-4 rounded font-semibold ${
              side === OrderSide.BUY
                ? 'bg-green-600 text-white'
                : 'bg-gray-700 text-gray-400'
            }`}
          >
            Buy
          </button>
          <button
            type="button"
            onClick={() => setSide(OrderSide.SELL)}
            className={`py-2 px-4 rounded font-semibold ${
              side === OrderSide.SELL
                ? 'bg-red-600 text-white'
                : 'bg-gray-700 text-gray-400'
            }`}
          >
            Sell
          </button>
        </div>

        {/* Order Type */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setOrderType(OrderType.LIMIT)}
            className={`py-2 px-4 rounded text-sm ${
              orderType === OrderType.LIMIT
                ? 'bg-primary-600 text-white'
                : 'bg-gray-700 text-gray-400'
            }`}
          >
            Limit
          </button>
          <button
            type="button"
            onClick={() => setOrderType(OrderType.MARKET)}
            className={`py-2 px-4 rounded text-sm ${
              orderType === OrderType.MARKET
                ? 'bg-primary-600 text-white'
                : 'bg-gray-700 text-gray-400'
            }`}
          >
            Market
          </button>
        </div>

        {/* Price */}
        {orderType === OrderType.LIMIT && (
          <div>
            <label className="block text-sm text-gray-400 mb-1">
              Price (${price.toFixed(3)})
            </label>
            <input
              type="range"
              min="0.01"
              max="0.99"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(parseFloat(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>$0.01</span>
              <span>$0.99</span>
            </div>
          </div>
        )}

        {/* Quantity */}
        <div>
          <label className="block text-sm text-gray-400 mb-1">Quantity</label>
          <input
            type="number"
            min="1"
            value={quantity}
            onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        {/* Summary */}
        <div className="bg-gray-700 rounded p-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-400">Cost</span>
            <span className="text-white">${totalCost.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Fee (2%)</span>
            <span className="text-white">${fee.toFixed(2)}</span>
          </div>
          <div className="flex justify-between font-semibold text-base border-t border-gray-600 pt-2">
            <span>Total</span>
            <span className={side === OrderSide.BUY ? 'text-red-400' : 'text-green-400'}>
              ${total.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Balance */}
        <div className="text-sm">
          <span className="text-gray-400">Available Balance: </span>
          <span className="text-white font-semibold">${balance.toFixed(2)}</span>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting || (side === OrderSide.BUY && total > balance)}
          className={`w-full py-3 px-4 rounded font-semibold ${
            side === OrderSide.BUY
              ? 'bg-green-600 hover:bg-green-700 text-white'
              : 'bg-red-600 hover:bg-red-700 text-white'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {isSubmitting
            ? 'Placing Order...'
            : `${side === OrderSide.BUY ? 'Buy' : 'Sell'} ${quantity} Shares`}
        </button>
      </form>
    </div>
  );
}

