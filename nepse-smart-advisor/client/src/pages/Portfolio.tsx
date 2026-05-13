import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { portfolioAPI, tradingAPI } from '../services/api';
import { PortfolioSummary, Stock, Trade } from '../types';
import PortfolioSummaryCard from '../components/trading/PortfolioSummaryCard';
import HoldingsTable from '../components/trading/HoldingsTable';
import TradeHistoryTable from '../components/trading/TradeHistoryTable';
import BuySellModal from '../components/trading/BuySellModal';
import useSocket from '../hooks/useSocket';
import PortfolioPerformanceChart from '../components/charts/PortfolioPerformanceChart';
import PageHeader from '../components/ui/PageHeader';
import StateCard from '../components/ui/StateCard';

const PortfolioPage: React.FC = () => {
  const [portfolio, setPortfolio] = useState<PortfolioSummary | null>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<{ stock: Stock; side: 'BUY' | 'SELL' } | null>(null);
  const { socket } = useSocket();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [portfolioRes, historyRes] = await Promise.all([portfolioAPI.performance(), tradingAPI.history()]);
      setPortfolio(portfolioRes);
      setTrades(historyRes);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to load portfolio');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!socket) return;
    const handlePortfolioUpdate = (payload: any) => {
      if (payload?.data) setPortfolio(payload.data);
    };
    socket.on('portfolio-update', handlePortfolioUpdate);
    return () => {
      socket.off('portfolio-update', handlePortfolioUpdate);
    };
  }, [socket]);

  const openTrade = (symbol: string, side: 'BUY' | 'SELL') => {
    const holding = portfolio?.holdings.find((item) => item.symbol === symbol);
    setModal({
      side,
      stock: {
        symbol,
        name: symbol,
        sector: 'Other',
        isActive: true,
        currentPrice: holding?.currentPrice || holding?.averageBuyPrice || 0,
      },
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Virtual Trading"
        title="Portfolio"
        subtitle="Virtual NPR balance, holdings, performance, and realized/unrealized profit or loss."
        actions={
          <button
            onClick={() => void load()}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs text-slate-200 hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-accent"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        }
      />

      {error && <StateCard tone="error" title="Portfolio unavailable" message={error} onAction={() => void load()} />}

      <PortfolioSummaryCard portfolio={portfolio} />
      <PortfolioPerformanceChart portfolio={portfolio} />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Holdings</h2>
        {loading && !portfolio ? (
          <div className="h-32 rounded-xl bg-white/5 animate-pulse" />
        ) : (
          <HoldingsTable holdings={portfolio?.holdings || []} onTrade={openTrade} />
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Trade History</h2>
        <TradeHistoryTable trades={trades} />
      </section>

      <BuySellModal
        open={Boolean(modal)}
        stock={modal?.stock || null}
        side={modal?.side || 'BUY'}
        onClose={() => setModal(null)}
        onCompleted={load}
      />
    </div>
  );
};

export default PortfolioPage;
