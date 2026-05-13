import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { X, ShoppingCart, TrendingDown } from 'lucide-react';
import { tradingAPI } from '../../services/api';
import { Stock } from '../../types';
import { formatCurrency } from '../../utils/formatters';

interface Props {
  stock: Stock | null;
  side: 'BUY' | 'SELL';
  open: boolean;
  onClose: () => void;
  onCompleted?: () => void;
}

const BuySellModal: React.FC<Props> = ({ stock, side, open, onClose, onCompleted }) => {
  const [quantity, setQuantity] = useState(10);
  const [submitting, setSubmitting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const price = stock?.currentPrice ?? stock?.latestPrice?.close ?? 0;

  const estimatedAmount = useMemo(() => quantity * price, [quantity, price]);

  if (!open || !stock) return null;

  const submit = async () => {
    try {
      setSubmitting(true);
      let result: { message?: string } | undefined;
      if (side === 'BUY') {
        result = await tradingAPI.buy(stock.symbol, quantity);
      } else {
        result = await tradingAPI.sell(stock.symbol, quantity);
      }
      toast.success(`${side === 'BUY' ? 'Bought' : 'Sold'} ${quantity} shares of ${stock.symbol}`);
      if (result?.message) toast(result.message, { duration: 4500 });
      onCompleted?.();
      setConfirming(false);
      onClose();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || `${side} order failed`);
    } finally {
      setSubmitting(false);
    }
  };

  const requestSubmit = () => {
    if (!Number.isFinite(quantity) || quantity <= 0) {
      toast.error('Quantity must be greater than zero');
      return;
    }
    setConfirming(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#050816] p-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-50">
              {side === 'BUY' ? 'Buy' : 'Sell'} {stock.symbol}
            </h2>
            <p className="text-xs text-slate-400">{stock.name}</p>
          </div>
          <button
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10"
            title="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-lg border border-white/10 bg-slate-950/60 p-3">
            <p className="text-slate-400">Latest Price</p>
            <p className="mt-1 font-semibold text-slate-100">{formatCurrency(price)}</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-slate-950/60 p-3">
            <p className="text-slate-400">Estimated Amount</p>
            <p className="mt-1 font-semibold text-slate-100">{formatCurrency(estimatedAmount)}</p>
          </div>
        </div>

        <label className="mt-4 block text-xs text-slate-300">
          Quantity
          <input
            type="number"
            min={1}
            step={1}
            value={quantity}
            onChange={(event) => setQuantity(Math.max(1, Math.floor(Number(event.target.value) || 1)))}
            className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-slate-50 focus:border-accent focus:outline-none"
          />
        </label>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            onClick={requestSubmit}
            disabled={submitting || price <= 0}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
              side === 'BUY'
                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                : 'bg-red-500 text-white hover:bg-red-400'
            }`}
          >
            {side === 'BUY' ? <ShoppingCart className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
            {submitting ? 'Placing...' : side}
          </button>
        </div>

        {confirming && (
          <div className="mt-4 rounded-lg border border-amber-400/30 bg-amber-500/10 p-3 text-xs">
            <p className="font-semibold text-amber-200">Confirm virtual trade</p>
            <p className="mt-1 text-slate-300">
              {side} {quantity} shares of {stock.symbol} for an estimated {formatCurrency(estimatedAmount)}.
              This uses virtual NPR only.
            </p>
            <div className="mt-3 flex justify-end gap-2">
              <button
                onClick={() => setConfirming(false)}
                className="rounded border border-white/10 px-3 py-1.5 text-slate-300 hover:bg-white/5"
              >
                Back
              </button>
              <button
                onClick={submit}
                disabled={submitting}
                className="rounded bg-amber-400 px-3 py-1.5 font-semibold text-slate-950 disabled:opacity-50"
              >
                Confirm
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BuySellModal;
