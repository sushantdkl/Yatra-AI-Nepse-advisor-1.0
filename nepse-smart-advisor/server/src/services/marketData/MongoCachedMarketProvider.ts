import { MarketSnapshot } from '../../models/MarketSnapshot';
import { StockPrice } from '../../models/StockPrice';
import {
  NormalizedCompany,
  NormalizedMarketStock,
  NormalizedMarketSummary,
  NormalizedNepseIndex,
  NormalizedStockHistoryPoint,
} from '../../types/marketData';
import { MarketDataProvider, MarketDataResponse, MarketProviderHealth } from './MarketDataProvider';
import { createResponse, isMarketOpenNow, normalizeQuotes } from './providerUtils';

type SnapshotKey =
  | 'nepse_health'
  | 'nepse_live_market'
  | 'nepse_summary'
  | 'nepse_top_gainers'
  | 'nepse_top_losers'
  | 'nepse_company_list'
  | 'nepse_index'
  | 'nepse_status';

export class MongoCachedMarketProvider implements MarketDataProvider {
  readonly name = 'mongo_cache' as const;

  async getHealth(): Promise<MarketDataResponse<MarketProviderHealth>> {
    const snapshot = await this.getSnapshot('nepse_live_market');
    return this.fromSnapshot(snapshot, { ok: Boolean(snapshot), provider: this.name }, 'Loaded MongoDB market cache health');
  }

  async getLiveMarket(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    const snapshot = await this.getSnapshot('nepse_live_market');
    return this.fromSnapshot(snapshot, normalizeQuotes(snapshot?.data), 'Loaded market data from MongoDB cache');
  }

  async getMarketSummary(): Promise<MarketDataResponse<NormalizedMarketSummary>> {
    const snapshot = await this.getSnapshot('nepse_summary');
    if (snapshot) {
      return this.fromSnapshot(
        snapshot,
        { ...(snapshot.data as NormalizedMarketSummary), isMarketOpen: isMarketOpenNow() },
        'Loaded market summary from MongoDB cache'
      );
    }

    const live = await this.getLiveMarket();
    const rows = live.data || [];
    const summary: NormalizedMarketSummary = {
      totalVolume: rows.reduce((sum, row) => sum + row.volume, 0),
      totalTurnover: rows.reduce((sum, row) => sum + row.turnover, 0),
      totalTransactions: rows.length,
      advancers: rows.filter((row) => row.changePercent > 0).length,
      decliners: rows.filter((row) => row.changePercent < 0).length,
      unchanged: rows.filter((row) => row.changePercent === 0).length,
      isMarketOpen: isMarketOpenNow(),
      lastUpdated: live.lastUpdated || new Date().toISOString(),
    };
    return createResponse({
      data: summary,
      source: rows.length ? 'cached' : 'unavailable',
      provider: this.name,
      isLive: false,
      success: rows.length > 0,
      message: rows.length ? 'Built market summary from MongoDB market cache' : 'No MongoDB market summary is available',
      lastUpdated: live.lastUpdated,
    });
  }

  async getTopGainers(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    const market = await this.getLiveMarket();
    const rows = [...(market.data || [])].sort((a, b) => b.changePercent - a.changePercent).slice(0, 10);
    return this.cachedRows(rows, 'Loaded top gainers from MongoDB cache', market.lastUpdated);
  }

  async getTopLosers(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    const market = await this.getLiveMarket();
    const rows = [...(market.data || [])].sort((a, b) => a.changePercent - b.changePercent).slice(0, 10);
    return this.cachedRows(rows, 'Loaded top losers from MongoDB cache', market.lastUpdated);
  }

  async getCompanies(): Promise<MarketDataResponse<NormalizedCompany[]>> {
    const market = await this.getLiveMarket();
    const companies = (market.data || []).map((row) => ({
      symbol: row.symbol,
      companyName: row.companyName,
      sector: row.sector,
    }));
    return createResponse({
      data: companies,
      source: companies.length ? 'cached' : 'unavailable',
      provider: this.name,
      isLive: false,
      success: companies.length > 0,
      message: companies.length ? 'Built company list from MongoDB market cache' : 'No MongoDB company cache is available',
      lastUpdated: market.lastUpdated,
    });
  }

  async getNepseIndex(): Promise<MarketDataResponse<NormalizedNepseIndex[]>> {
    const snapshot = await this.getSnapshot('nepse_index');
    return this.fromSnapshot(snapshot, (snapshot?.data || []) as NormalizedNepseIndex[], 'Loaded NEPSE index from MongoDB cache');
  }

  async getStockBySymbol(symbol: string): Promise<MarketDataResponse<NormalizedMarketStock | null>> {
    const market = await this.getLiveMarket();
    const quote = (market.data || []).find((row) => row.symbol === symbol.toUpperCase()) || null;
    return createResponse({
      data: quote,
      source: quote ? 'cached' : 'unavailable',
      provider: this.name,
      isLive: false,
      success: Boolean(quote),
      message: quote ? `Loaded ${symbol.toUpperCase()} from MongoDB market cache` : `${symbol.toUpperCase()} not found in MongoDB market cache`,
      lastUpdated: market.lastUpdated,
    });
  }

  async getStockHistory(symbol: string): Promise<MarketDataResponse<NormalizedStockHistoryPoint[]>> {
    const upperSymbol = symbol.toUpperCase();
    const snapshots = await MarketSnapshot.find({ key: /^market_history:/ }).sort({ fetchedAt: 1 }).limit(500).lean();
    const history = snapshots
      .map((snapshot) => {
        const quote = normalizeQuotes(snapshot.data).find((row) => row.symbol === upperSymbol);
        if (!quote) return null;
        return {
          symbol: upperSymbol,
          date: snapshot.fetchedAt.toISOString(),
          open: quote.open,
          high: quote.high,
          low: quote.low,
          close: quote.ltp,
          volume: quote.volume,
          turnover: quote.turnover,
          change: quote.change,
          changePercent: quote.changePercent,
        };
      })
      .filter(Boolean) as NormalizedStockHistoryPoint[];

    if (history.length) {
      return createResponse({
        data: history,
        source: 'cached',
        provider: this.name,
        isLive: false,
        message: `Built ${upperSymbol} chart history from MongoDB market snapshots`,
        lastUpdated: history[history.length - 1].date,
      });
    }

    const prices = await StockPrice.find({ symbol: upperSymbol }).sort({ date: 1 }).lean();
    const stockPriceHistory = prices.map((price) => ({
      symbol: price.symbol,
      date: price.date.toISOString(),
      open: price.open ?? price.close,
      high: price.high ?? price.close,
      low: price.low ?? price.close,
      close: price.close,
      volume: price.volume || 0,
      turnover: price.turnover || 0,
      change: price.priceChange || 0,
      changePercent: price.percentChange || 0,
    }));

    return createResponse({
      data: stockPriceHistory,
      source: stockPriceHistory.length ? 'cached' : 'unavailable',
      provider: this.name,
      isLive: false,
      success: stockPriceHistory.length > 0,
      message: stockPriceHistory.length
        ? `Loaded ${upperSymbol} chart history from stored prices`
        : `${upperSymbol} chart history is not cached yet`,
      lastUpdated: stockPriceHistory[stockPriceHistory.length - 1]?.date,
    });
  }

  async getMarketStatus(): Promise<MarketDataResponse<NormalizedMarketSummary>> {
    return this.getMarketSummary();
  }

  private async getSnapshot(key: SnapshotKey) {
    return MarketSnapshot.findOne({ key }).sort({ fetchedAt: -1 }).lean();
  }

  private fromSnapshot<T>(snapshot: any, data: T, message: string): MarketDataResponse<T> {
    return createResponse({
      data,
      source: snapshot ? 'cached' : 'unavailable',
      provider: this.name,
      isLive: false,
      success: Boolean(snapshot),
      message: snapshot ? message : 'No MongoDB market snapshot is available',
      error: snapshot ? undefined : 'No MongoDB market snapshot is available',
      lastUpdated: snapshot?.fetchedAt?.toISOString(),
    });
  }

  private cachedRows(rows: NormalizedMarketStock[], message: string, lastUpdated?: string): MarketDataResponse<NormalizedMarketStock[]> {
    return createResponse({
      data: rows,
      source: rows.length ? 'cached' : 'unavailable',
      provider: this.name,
      isLive: false,
      success: rows.length > 0,
      message: rows.length ? message : 'No MongoDB market rows are available',
      lastUpdated,
    });
  }
}
