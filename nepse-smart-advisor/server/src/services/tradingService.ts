import { PortfolioHolding } from '../models/Portfolio';
import { Trade } from '../models/Trade';
import { getLatestMarketPrice, validateMarketSymbol } from './marketDataService';
import { getOrCreatePortfolio, getPortfolioSummary, resolveTradingUser } from './portfolioService';

const validateQuantity = (quantity: number) => {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error('Quantity must be a positive whole number of shares');
  }
};

const findHolding = (holdings: PortfolioHolding[], symbol: string) =>
  holdings.find((holding) => holding.symbol === symbol);

export const buyStock = async (input: {
  userId?: string;
  displayName?: string;
  symbol: string;
  quantity: number;
}) => {
  const symbol = input.symbol.toUpperCase();
  validateQuantity(input.quantity);

  const isValidSymbol = await validateMarketSymbol(symbol);
  if (!isValidSymbol) {
    throw new Error(`${symbol} is not a valid NEPSE symbol`);
  }

  const trader = resolveTradingUser(input.userId, input.displayName);
  const price = await getLatestMarketPrice(symbol);
  const tradePriceSource = price.source === 'fallback' ? 'practice' : price.source;
  const practiceMessage =
    tradePriceSource === 'practice'
      ? 'Trade used fallback/local market data and is clearly labeled practice.'
      : undefined;
  const portfolio = await getOrCreatePortfolio(trader.userId, trader.displayName);
  const grossAmount = Number((price.price * input.quantity).toFixed(2));

  if (portfolio.balance < grossAmount) {
    throw new Error('Insufficient virtual balance for this buy order');
  }

  const holding = findHolding(portfolio.holdings, symbol);
  if (holding) {
    const existingCost = holding.quantity * holding.averageBuyPrice;
    const newCost = grossAmount;
    const newQuantity = holding.quantity + input.quantity;
    holding.quantity = newQuantity;
    holding.averageBuyPrice = Number(((existingCost + newCost) / newQuantity).toFixed(2));
  } else {
    portfolio.holdings.push({
      symbol,
      quantity: input.quantity,
      averageBuyPrice: price.price,
      realizedProfitLoss: 0,
    });
  }

  portfolio.balance = Number((portfolio.balance - grossAmount).toFixed(2));
  await portfolio.save();

  const trade = await Trade.create({
    userId: trader.userId,
    symbol,
    side: 'BUY',
    quantity: input.quantity,
    price: price.price,
    grossAmount,
    realizedProfitLoss: 0,
    priceSource: tradePriceSource,
    kathmanduTime: price.kathmanduTime,
  });

  return {
    success: true,
    trade,
    portfolio: await getPortfolioSummary(trader.userId, trader.displayName),
    priceSource: tradePriceSource,
    isLivePrice: Boolean(price.isLive),
    message: practiceMessage,
  };
};

export const sellStock = async (input: {
  userId?: string;
  displayName?: string;
  symbol: string;
  quantity: number;
}) => {
  const symbol = input.symbol.toUpperCase();
  validateQuantity(input.quantity);

  const isValidSymbol = await validateMarketSymbol(symbol);
  if (!isValidSymbol) {
    throw new Error(`${symbol} is not a valid NEPSE symbol`);
  }

  const trader = resolveTradingUser(input.userId, input.displayName);
  const price = await getLatestMarketPrice(symbol);
  const tradePriceSource = price.source === 'fallback' ? 'practice' : price.source;
  const practiceMessage =
    tradePriceSource === 'practice'
      ? 'Trade used fallback/local market data and is clearly labeled practice.'
      : undefined;
  const portfolio = await getOrCreatePortfolio(trader.userId, trader.displayName);
  const holding = findHolding(portfolio.holdings, symbol);

  if (!holding || holding.quantity < input.quantity) {
    throw new Error('Cannot sell more shares than currently owned');
  }

  const grossAmount = Number((price.price * input.quantity).toFixed(2));
  const realizedProfitLoss = Number(
    ((price.price - holding.averageBuyPrice) * input.quantity).toFixed(2)
  );

  holding.quantity -= input.quantity;
  holding.realizedProfitLoss = Number((holding.realizedProfitLoss + realizedProfitLoss).toFixed(2));
  portfolio.realizedProfitLoss = Number(
    (portfolio.realizedProfitLoss + realizedProfitLoss).toFixed(2)
  );
  portfolio.balance = Number((portfolio.balance + grossAmount).toFixed(2));
  portfolio.holdings = portfolio.holdings.filter((item) => item.quantity > 0);
  await portfolio.save();

  const trade = await Trade.create({
    userId: trader.userId,
    symbol,
    side: 'SELL',
    quantity: input.quantity,
    price: price.price,
    grossAmount,
    realizedProfitLoss,
    priceSource: tradePriceSource,
    kathmanduTime: price.kathmanduTime,
  });

  return {
    success: true,
    trade,
    portfolio: await getPortfolioSummary(trader.userId, trader.displayName),
    priceSource: tradePriceSource,
    isLivePrice: Boolean(price.isLive),
    message: practiceMessage,
  };
};

export const getTradeHistory = async (userId?: string, limit = 100) => {
  const trader = resolveTradingUser(userId);
  return Trade.find({ userId: trader.userId }).sort({ createdAt: -1 }).limit(limit).lean();
};
