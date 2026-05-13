import { mockStockSuggestions, mockValidateStock } from '../data/mockNepseData';
import { SourceAwareResponse } from '../types/marketData';
import { marketDataService } from './marketData/MarketDataService';

export const getKathmanduTimestamp = (date = new Date()): string =>
  marketDataService.getKathmanduTimestamp(date);

export const getNepseHealth = async (): Promise<SourceAwareResponse<unknown>> =>
  marketDataService.getHealth();

export const getNepseSummary = async (): Promise<SourceAwareResponse<unknown>> =>
  marketDataService.getMarketSummary();

export const getNepseLiveMarket = async (): Promise<SourceAwareResponse<unknown>> =>
  marketDataService.getLiveMarket();

export const getNepsePriceVolume = async (): Promise<SourceAwareResponse<unknown>> =>
  marketDataService.getLiveMarket();

export const getNepseTopGainers = async (): Promise<SourceAwareResponse<unknown>> =>
  marketDataService.getTopGainers();

export const getNepseTopLosers = async (): Promise<SourceAwareResponse<unknown>> =>
  marketDataService.getTopLosers();

export const getNepseTopTurnovers = async (): Promise<SourceAwareResponse<unknown>> =>
  marketDataService.getTopTurnovers();

export const getNepseCompanyList = async (): Promise<SourceAwareResponse<unknown>> =>
  marketDataService.getCompanies();

export const getNepseIndex = async (): Promise<SourceAwareResponse<unknown>> =>
  marketDataService.getNepseIndex();

export const validateStockSymbol = async (symbol: string): Promise<SourceAwareResponse<unknown>> => {
  const upperSymbol = symbol.toUpperCase();
  const stock = await marketDataService.getStockBySymbol(upperSymbol);
  if (stock.data) {
    return {
      ...stock,
      data: { ...mockValidateStock(upperSymbol), valid: true, symbol: upperSymbol, stock: stock.data },
      message: `${upperSymbol} is available from ${stock.provider}`,
    };
  }

  return {
    ...stock,
    success: false,
    data: { ...mockValidateStock(upperSymbol), valid: false, symbol: upperSymbol },
    message: `${upperSymbol} could not be validated from market data providers`,
  };
};

export const getStockSuggestions = async (symbol: string): Promise<SourceAwareResponse<unknown>> => {
  const upperSymbol = symbol.toUpperCase();
  const companies = await marketDataService.getCompanies();
  const suggestions = Array.isArray(companies.data)
    ? companies.data
        .filter((company) => company.symbol.includes(upperSymbol) || company.companyName.toUpperCase().includes(upperSymbol))
        .slice(0, 10)
    : mockStockSuggestions(upperSymbol);

  return {
    ...companies,
    data: suggestions,
    message: `Suggestions for ${upperSymbol}`,
  };
};

export const getApiStatus = () => marketDataService.getStatusResponse();

export const clearCache = async () => {
  await marketDataService.clearCache();
};
