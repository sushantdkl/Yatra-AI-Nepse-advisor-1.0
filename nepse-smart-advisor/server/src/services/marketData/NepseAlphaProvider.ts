import axios, { AxiosInstance } from 'axios';
import {
  NormalizedCompany,
  NormalizedMarketStock,
  NormalizedMarketSummary,
  NormalizedNepseIndex,
  NormalizedStockHistoryPoint,
} from '../../types/marketData';
import { MarketDataProvider, MarketDataResponse, MarketProviderHealth } from './MarketDataProvider';
import { createResponse, getErrorMessage } from './providerUtils';

export class NepseAlphaProvider implements MarketDataProvider {
  readonly name = 'nepsealpha' as const;
  private readonly client: AxiosInstance;

  constructor(private readonly baseUrl = 'https://nepsealpha.com') {
    this.client = axios.create({
      baseURL: baseUrl,
      timeout: Number(process.env.MARKET_PROVIDER_TIMEOUT_MS || 10000),
      headers: {
        Accept: 'text/html,application/xhtml+xml',
        'User-Agent': 'Yatra-Smart-Advisor/2.0',
      },
    });
  }

  async getHealth(): Promise<MarketDataResponse<MarketProviderHealth>> {
    return createResponse({
      data: {
        ok: (process.env.ENABLE_SCRAPER_PROVIDERS || 'true') !== 'false',
        provider: this.name,
        details: 'Optional enrichment scraper; not used for whole-market live data',
      },
      source: 'fallback',
      provider: this.name,
      isLive: false,
      message: 'NepseAlpha enrichment provider is configured',
    });
  }

  async getLiveMarket(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    return this.unavailable([], 'NepseAlpha provider is disabled for whole-market live data');
  }

  async getMarketSummary(): Promise<MarketDataResponse<NormalizedMarketSummary>> {
    return this.unavailable({ lastUpdated: new Date().toISOString() }, 'NepseAlpha market summary enrichment is unavailable');
  }

  async getTopGainers(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    return this.unavailable([], 'NepseAlpha top gainers enrichment is unavailable');
  }

  async getTopLosers(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    return this.unavailable([], 'NepseAlpha top losers enrichment is unavailable');
  }

  async getCompanies(): Promise<MarketDataResponse<NormalizedCompany[]>> {
    return this.unavailable([], 'NepseAlpha company enrichment is unavailable');
  }

  async getNepseIndex(): Promise<MarketDataResponse<NormalizedNepseIndex[]>> {
    return this.unavailable([], 'NepseAlpha index enrichment is unavailable');
  }

  async getStockBySymbol(symbol: string): Promise<MarketDataResponse<NormalizedMarketStock | null>> {
    return this.unavailable(null, `NepseAlpha stock enrichment is unavailable for ${symbol.toUpperCase()}`);
  }

  async getStockHistory(symbol: string): Promise<MarketDataResponse<NormalizedStockHistoryPoint[]>> {
    if ((process.env.ENABLE_SCRAPER_PROVIDERS || 'true') === 'false') {
      return this.unavailable([], 'NepseAlpha enrichment scrapers are disabled');
    }

    try {
      await this.client.get(`/stocks/${symbol.toUpperCase()}`);
      return this.unavailable([], `NepseAlpha page is reachable, but no stable chart table parser is configured for ${symbol.toUpperCase()}`);
    } catch (error) {
      return this.unavailable([], `NepseAlpha enrichment failed for ${symbol.toUpperCase()}`, getErrorMessage(error));
    }
  }

  async getMarketStatus(): Promise<MarketDataResponse<NormalizedMarketSummary>> {
    return this.getMarketSummary();
  }

  private unavailable<T>(data: T, message: string, error?: string): MarketDataResponse<T> {
    return createResponse({
      data,
      source: 'unavailable',
      provider: this.name,
      isLive: false,
      success: false,
      message,
      error,
    });
  }
}
