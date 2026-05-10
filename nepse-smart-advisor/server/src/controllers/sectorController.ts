import { Request, Response } from 'express';
import { Stock } from '../models/Stock';
import { StockPrice } from '../models/StockPrice';
import { analyzeFundamentals } from '../services/fundamentalAnalysis';

export const getAllSectors = async (_req: Request, res: Response) => {
  try {
    const sectors = await Stock.aggregate([
      { $group: { _id: '$sector', stockCount: { $sum: 1 } } },
    ]);

    const sectorSummaries = [] as any[];

    for (const s of sectors) {
      const sectorName = s._id;
      const sectorStocks = await Stock.find({ sector: sectorName }).lean();
      const symbols = sectorStocks.map((st) => st.symbol);

      const latestPrices = await StockPrice.aggregate([
        { $match: { symbol: { $in: symbols } } },
        { $sort: { date: -1 } },
        { $group: { _id: '$symbol', doc: { $first: '$$ROOT' } } },
      ]);

      const docs = latestPrices.map((p: any) => p.doc);

      let totalPe = 0;
      let peCount = 0;
      let totalMarketCap = 0;

      for (const stock of sectorStocks) {
        const fundamentals = await analyzeFundamentals(stock.symbol);
        totalPe += fundamentals.pe;
        peCount += 1;

        const latest = docs.find((d) => d.symbol === stock.symbol);
        if (latest && stock.listedShares) {
          totalMarketCap += latest.close * stock.listedShares;
        }
      }

      const avgPE = peCount ? totalPe / peCount : 0;

      const sectorChangePercent =
        docs.length > 0
          ? docs.reduce((sum, d) => sum + (d.percentChange || 0), 0) /
            docs.length
          : 0;

      const topDoc = docs.sort(
        (a, b) => (b.percentChange || 0) - (a.percentChange || 0)
      )[0];

      const topStock =
        topDoc && sectorStocks.find((st) => st.symbol === topDoc.symbol);

      sectorSummaries.push({
        name: sectorName,
        stockCount: s.stockCount,
        avgPE,
        topStock,
        sectorChangePercent,
        totalMarketCap,
      });
    }

    return res.json(sectorSummaries);
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to get sectors' });
  }
};

export const getSectorStocks = async (req: Request, res: Response) => {
  try {
    const { sector } = req.params;
    const stocks = await Stock.find({ sector }).lean();
    const symbols = stocks.map((s) => s.symbol);

    const latestPrices = await StockPrice.aggregate([
      { $match: { symbol: { $in: symbols } } },
      { $sort: { date: -1 } },
      { $group: { _id: '$symbol', doc: { $first: '$$ROOT' } } },
    ]);

    const priceMap = new Map(latestPrices.map((p: any) => [p._id, p.doc]));

    const data = stocks.map((s) => ({
      ...s,
      latestPrice: priceMap.get(s.symbol) || null,
    }));

    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Failed to get sector stocks',
    });
  }
};
