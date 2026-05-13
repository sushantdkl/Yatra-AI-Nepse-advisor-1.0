import { Stock } from '../models/Stock';
import { StockPrice, IStockPrice } from '../models/StockPrice';
import { mockLiveMarket } from '../data/mockNepseData';
import { NormalizedMarketStock } from '../types/marketData';
import { marketDataService } from './marketData/MarketDataService';

const toSeedRow = (row: NormalizedMarketStock) => ({
  symbol: row.symbol,
  name: row.companyName || row.symbol,
  ltp: row.ltp,
  close: row.ltp,
  open: row.open || row.ltp,
  high: row.high || row.ltp,
  low: row.low || row.ltp,
  volume: row.volume || 0,
  change: row.change || 0,
  percentChange: row.changePercent || 0,
  sector: row.sector || 'Other',
});

export const createTodayPriceFromRealData = async (
  symbol: string,
  realData: any
): Promise<IStockPrice | null> => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existingPrice = await StockPrice.findOne({ symbol, date: today });
    if (existingPrice) return existingPrice;

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const previousRecord = await StockPrice.findOne({ symbol, date: yesterday });
    const ltp = Number(realData.ltp || realData.close || 0);
    const prevClose = Number(previousRecord?.close || realData.previousClose || realData.close || realData.open || ltp || 0);
    const priceChange = Number(realData.change ?? (prevClose > 0 ? ltp - prevClose : 0));

    const priceRecord = new StockPrice({
      symbol,
      date: today,
      open: Number(realData.open || ltp || 0),
      high: Number(realData.high || ltp || 0),
      low: Number(realData.low || ltp || 0),
      close: ltp,
      volume: Number(realData.volume || 0),
      turnover: Number(realData.turnover || ltp * Number(realData.volume || 0)),
      transactions: Math.floor(Number(realData.volume || 0) / 20),
      prevClose,
      priceChange,
      percentChange: prevClose > 0 ? (priceChange / prevClose) * 100 : Number(realData.percentChange || 0),
    });

    await priceRecord.save();
    return priceRecord;
  } catch (err) {
    console.error(`Error creating price record for ${symbol}:`, err);
    return null;
  }
};

export const populateDatabase = async (): Promise<void> => {
  console.log('Starting provider-based data population...');

  let rows: any[] = [];
  let sourceMessage = 'local fallback development data';

  try {
    const market = await marketDataService.getLiveMarket();
    rows = (market.data || []).map(toSeedRow);
    sourceMessage = `${market.provider || 'unknown'} (${market.source})`;
  } catch (error) {
    console.warn('MarketDataService failed during seed; using local development fallback.', error);
  }

  if (!rows.length) {
    rows = mockLiveMarket.map((s) => ({
      symbol: s.symbol,
      name: s.companyName,
      ltp: s.lastUpdatedPrice,
      close: s.closingPrice,
      open: s.openPrice,
      high: s.highPrice,
      low: s.lowPrice,
      volume: s.totalVolume,
      change: s.change,
      percentChange: s.changePercent,
      sector: 'Other',
    }));
    sourceMessage = 'local fallback development data';
  }

  console.log(`Using ${sourceMessage} with ${rows.length} stocks`);

  for (const stockData of rows) {
    try {
      const allowedSectors = [
        'Banking',
        'Commercial Bank',
        'Hydropower',
        'Insurance',
        'Life Insurance',
        'Non-Life Insurance',
        'Finance',
        'Microfinance',
        'Manufacturing',
        'Hotels',
        'Trading',
        'Others',
        'Other',
      ];
      const sector = allowedSectors.includes(stockData.sector) ? stockData.sector : 'Other';

      await Stock.findOneAndUpdate(
        { symbol: stockData.symbol },
        {
          $set: {
            symbol: stockData.symbol,
            name: stockData.name || stockData.symbol,
            sector,
            isActive: true,
          },
        },
        { upsert: true, new: true }
      );

      await createTodayPriceFromRealData(stockData.symbol, stockData);
    } catch (err) {
      console.error(`Error processing stock ${stockData.symbol}:`, err);
    }
  }

  console.log(`Database updated with ${rows.length} stocks from ${sourceMessage}`);
};
