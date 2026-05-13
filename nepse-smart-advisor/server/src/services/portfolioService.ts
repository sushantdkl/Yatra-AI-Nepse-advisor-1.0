import { Portfolio } from '../models/Portfolio';
import { Trade } from '../models/Trade';
import { getLatestMarketPrice } from './marketDataService';

const DEFAULT_USER_ID = process.env.DEFAULT_TRADER_USER_ID || 'demo-trader';
const DEFAULT_DISPLAY_NAME = process.env.DEFAULT_TRADER_DISPLAY_NAME || 'Yatra Demo Trader';

export const getStartingBalance = (): number => {
  const configured = Number(process.env.STARTING_BALANCE_NPR);
  return Number.isFinite(configured) && configured > 0 ? configured : 1_000_000;
};

export const resolveTradingUser = (userId?: string, displayName?: string) => ({
  userId: userId || DEFAULT_USER_ID,
  displayName: displayName || DEFAULT_DISPLAY_NAME,
});

export const getOrCreatePortfolio = async (userId = DEFAULT_USER_ID, displayName = DEFAULT_DISPLAY_NAME) => {
  const startingBalance = getStartingBalance();
  const portfolio = await Portfolio.findOneAndUpdate(
    { userId },
    {
      $setOnInsert: {
        userId,
        displayName,
        balance: startingBalance,
        startingBalance,
        holdings: [],
        realizedProfitLoss: 0,
      },
    },
    { upsert: true, new: true }
  );

  if (!portfolio) {
    throw new Error('Unable to create virtual portfolio');
  }

  return portfolio;
};

export const getPortfolioSummary = async (userId = DEFAULT_USER_ID, displayName = DEFAULT_DISPLAY_NAME) => {
  const portfolio = await getOrCreatePortfolio(userId, displayName);
  const activeHoldings = portfolio.holdings.filter((holding) => holding.quantity > 0);

  const holdings = await Promise.all(
    activeHoldings.map(async (holding) => {
      try {
        const price = await getLatestMarketPrice(holding.symbol);
        const marketValue = holding.quantity * price.price;
        const costBasis = holding.quantity * holding.averageBuyPrice;
        const unrealizedProfitLoss = marketValue - costBasis;

        return {
          symbol: holding.symbol,
          quantity: holding.quantity,
          averageBuyPrice: holding.averageBuyPrice,
          currentPrice: price.price,
          marketValue,
          costBasis,
          realizedProfitLoss: holding.realizedProfitLoss,
          unrealizedProfitLoss,
          unrealizedProfitLossPercent: costBasis > 0 ? (unrealizedProfitLoss / costBasis) * 100 : 0,
          priceSource: price.source,
          kathmanduTime: price.kathmanduTime,
        };
      } catch {
        const marketValue = holding.quantity * holding.averageBuyPrice;
        return {
          symbol: holding.symbol,
          quantity: holding.quantity,
          averageBuyPrice: holding.averageBuyPrice,
          currentPrice: holding.averageBuyPrice,
          marketValue,
          costBasis: marketValue,
          realizedProfitLoss: holding.realizedProfitLoss,
          unrealizedProfitLoss: 0,
          unrealizedProfitLossPercent: 0,
          priceSource: 'practice',
          kathmanduTime: new Date().toLocaleString('en-NP', { timeZone: 'Asia/Kathmandu' }),
        };
      }
    })
  );

  const holdingsValue = holdings.reduce((sum, holding) => sum + holding.marketValue, 0);
  const unrealizedProfitLoss = holdings.reduce(
    (sum, holding) => sum + holding.unrealizedProfitLoss,
    0
  );
  const totalValue = portfolio.balance + holdingsValue;
  const totalProfitLoss = totalValue - portfolio.startingBalance;
  const tradeCount = await Trade.countDocuments({ userId });

  return {
    userId: portfolio.userId,
    displayName: portfolio.displayName,
    balance: portfolio.balance,
    startingBalance: portfolio.startingBalance,
    holdings,
    holdingsValue,
    totalValue,
    realizedProfitLoss: portfolio.realizedProfitLoss,
    unrealizedProfitLoss,
    totalProfitLoss,
    totalProfitLossPercent:
      portfolio.startingBalance > 0 ? (totalProfitLoss / portfolio.startingBalance) * 100 : 0,
    tradeCount,
    updatedAt: portfolio.updatedAt,
  };
};

export const getPortfolioPerformance = async (
  userId = DEFAULT_USER_ID,
  displayName = DEFAULT_DISPLAY_NAME
) => {
  const summary = await getPortfolioSummary(userId, displayName);
  const trades = await Trade.find({ userId }).sort({ createdAt: 1 }).lean();
  let runningCash = summary.startingBalance;
  let realized = 0;

  const equityCurve = trades.map((trade) => {
    if (trade.side === 'BUY') {
      runningCash -= trade.grossAmount;
    } else {
      runningCash += trade.grossAmount;
      realized += trade.realizedProfitLoss || 0;
    }

    return {
      date: trade.createdAt,
      cashBalance: runningCash,
      realizedProfitLoss: realized,
      tradeValue: trade.grossAmount,
      symbol: trade.symbol,
      side: trade.side,
    };
  });

  return {
    ...summary,
    equityCurve,
  };
};
