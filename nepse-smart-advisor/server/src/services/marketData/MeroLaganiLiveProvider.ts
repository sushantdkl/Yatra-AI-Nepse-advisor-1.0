import axios, { AxiosInstance } from 'axios';
import * as cheerio from 'cheerio';
import {
  NormalizedCompany,
  NormalizedMarketStock,
  NormalizedMarketSummary,
  NormalizedNepseIndex,
  NormalizedStockHistoryPoint,
} from '../../types/marketData';
import { MarketDataProvider, MarketDataResponse, MarketProviderHealth } from './MarketDataProvider';
import { createResponse, getErrorMessage, isMarketOpenNow, parseKathmanduDateTime, toNumber } from './providerUtils';

interface ParsedMarket {
  rows: NormalizedMarketStock[];
  asOf: string;
  htmlLength: number;
  tableRowCount: number;
  textRowCount: number;
  rawRowCount: number;
}

type SummarySource = 'market_summary' | 'computed_from_live_rows' | 'indices_page';

interface IndexOption {
  value: string;
  label: string;
}

export class MeroLaganiLiveProvider implements MarketDataProvider {
  readonly name = 'merolagani' as const;
  private readonly client: AxiosInstance;
  private readonly liveUrl: string;
  private readonly retryCount: number;
  private cachedMarket?: { expiresAt: number; market: ParsedMarket };
  private cachedSummaryPayload?: { expiresAt: number; payload: unknown; asOf: string };
  private cachedIndices?: { expiresAt: number; indices: NormalizedNepseIndex[]; asOf: string; indexSource: 'indices_page' };

  constructor(url?: string) {
    this.liveUrl = url || 'https://merolagani.com/latestmarket.aspx';
    this.retryCount = Math.max(1, Number(process.env.MARKET_PROVIDER_RETRY_COUNT || 1));
    this.client = axios.create({
      timeout: Number(process.env.MARKET_PROVIDER_TIMEOUT_MS || 5000),
      headers: {
        Accept: 'text/html,application/xhtml+xml',
        Referer: 'https://merolagani.com/',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Yatra/2.0 Safari/537.36',
      },
    });
  }

  async getHealth(): Promise<MarketDataResponse<MarketProviderHealth>> {
    try {
      const market = await this.fetchLiveMarket();
      return this.response(
        {
          ok: market.rows.length > 0,
          provider: this.name,
          details: {
            rows: market.rows.length,
            expectedMinimumRows: 200,
            url: this.liveUrl,
          },
        },
        'MeroLagani live market page is reachable',
        market.asOf,
        undefined,
        this.marketMeta(market, { summarySource: 'computed_from_live_rows', indexSource: 'unavailable' })
      );
    } catch (error) {
      return createResponse({
        data: { ok: false, provider: this.name, details: getErrorMessage(error) },
        source: 'unavailable',
        provider: this.name,
        isLive: false,
        success: false,
        message: 'MeroLagani live market page is unavailable',
        error: getErrorMessage(error),
      });
    }
  }

  async getLiveMarket(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    const market = await this.fetchLiveMarket();
    return this.response(
      market.rows,
      `Loaded ${market.rows.length} live market rows from MeroLagani`,
      market.asOf,
      undefined,
      this.marketMeta(market, { summarySource: 'computed_from_live_rows', indexSource: 'unavailable' })
    );
  }

  async getMarketSummary(): Promise<MarketDataResponse<NormalizedMarketSummary>> {
    const market = await this.fetchLiveMarket();
    const summary = this.buildSummary(market);
    let message = 'Computed market summary from MeroLagani live rows';
    let summarySource: SummarySource = 'computed_from_live_rows';
    let indexSource = 'unavailable';

    try {
      const summaryHtml = await this.fetchMarketSummaryHtml();
      const enriched = this.extractSummaryFromMarketSummaryPage(summaryHtml.html, summaryHtml.asOf || market.asOf);
      if (this.hasSummaryMetrics(enriched)) {
        Object.assign(summary, enriched, {
          isMarketOpen: isMarketOpenNow(),
          lastUpdated: enriched.lastUpdated || summaryHtml.asOf || market.asOf,
        });
        if (this.hasSummaryMetrics(enriched)) summarySource = 'market_summary';
        if (enriched.nepseIndex) indexSource = 'market_summary';
        message = 'Built market summary from MeroLagani MarketSummary page';
      }
    } catch {
      // MeroLagani often renders summary widgets dynamically. Continue to handler/fallback logic.
    }

    try {
      const summaryPayload = await this.fetchMarketSummaryPayload();
      const enriched = this.extractSummary(summaryPayload.payload, summaryPayload.asOf || market.asOf);
      if (this.hasSummaryMetrics(enriched)) {
        Object.assign(summary, enriched, {
          isMarketOpen: isMarketOpenNow(),
          lastUpdated: enriched.lastUpdated || summaryPayload.asOf || market.asOf,
        });
        summarySource = 'market_summary';
        if (enriched.nepseIndex) indexSource = 'market_summary';
        message = 'Built market summary from MeroLagani live table and market_summary handler';
      }
    } catch {
      // The live table is still authoritative for stock rows and breadth. Summary enrichment is optional.
    }

    if (indexSource === 'unavailable') {
      try {
        const fallback = await this.fetchIndicesFromIndicesPage();
        const indices = fallback.indices;
        const nepseIndex = indices.find((index) => index.name.toLowerCase().includes('nepse')) || indices[0];
        if (nepseIndex) {
          Object.assign(summary, {
            nepseIndex: nepseIndex.value,
            indexChange: nepseIndex.change,
            indexChangePercent: nepseIndex.changePercent,
            lastUpdated: nepseIndex.lastUpdated || summary.lastUpdated,
          });
          indexSource = 'indices_page';
        }
      } catch {
        // Keep computed live-row breadth if index fallback is unavailable.
      }
    }

    summary.summarySource = summarySource;
    summary.indexSource = indexSource;
    this.debugSummary(summarySource, indexSource, summary);

    return this.response(
      summary,
      message,
      summary.lastUpdated || market.asOf,
      undefined,
      this.marketMeta(market, { summarySource, indexSource, estimatedFields: summary.estimatedFields || [] })
    );
  }

  async getTopGainers(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    const market = await this.fetchLiveMarket();
    return this.response(
      [...market.rows].sort((a, b) => b.changePercent - a.changePercent).slice(0, 10),
      'Loaded MeroLagani top gainers from full live row set',
      market.asOf,
      undefined,
      this.marketMeta(market, { summarySource: 'computed_from_live_rows', indexSource: 'unavailable' })
    );
  }

  async getTopLosers(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    const market = await this.fetchLiveMarket();
    return this.response(
      [...market.rows].sort((a, b) => a.changePercent - b.changePercent).slice(0, 10),
      'Loaded MeroLagani top losers from full live row set',
      market.asOf,
      undefined,
      this.marketMeta(market, { summarySource: 'computed_from_live_rows', indexSource: 'unavailable' })
    );
  }

  async getTopTurnovers(): Promise<MarketDataResponse<NormalizedMarketStock[]>> {
    const market = await this.fetchLiveMarket();
    return this.response(
      [...market.rows].sort((a, b) => (b.turnover || b.ltp * b.volume) - (a.turnover || a.ltp * a.volume)).slice(0, 10),
      'Loaded MeroLagani top turnovers from full live row set',
      market.asOf,
      undefined,
      this.marketMeta(market, { summarySource: 'computed_from_live_rows', indexSource: 'unavailable' })
    );
  }

  async getCompanies(): Promise<MarketDataResponse<NormalizedCompany[]>> {
    const market = await this.fetchLiveMarket();
    return this.response(
      market.rows.map((row) => ({ symbol: row.symbol, companyName: row.companyName, sector: row.sector })),
      'Built company list from MeroLagani live table',
      market.asOf
    );
  }

  async getNepseIndex(): Promise<MarketDataResponse<NormalizedNepseIndex[]>> {
    try {
      const summaryHtml = await this.fetchMarketSummaryHtml();
      const indices = this.extractIndicesFromMarketSummaryPage(summaryHtml.html, summaryHtml.asOf);
      if (indices.length) {
        this.debug(`MeroLagani parsed index count: ${indices.length} (market_summary page)`);
        return this.response(
          indices,
          'Loaded live index data from MeroLagani MarketSummary page',
          summaryHtml.asOf,
          undefined,
          { rowCount: indices.length, indexSource: 'market_summary' }
        );
      }
    } catch (error) {
      this.debug(`MeroLagani MarketSummary page index parse failed: ${getErrorMessage(error)}`);
    }

    try {
      const summaryPayload = await this.fetchMarketSummaryPayload();
      const indices = this.extractIndices(summaryPayload.payload, summaryPayload.asOf);
      if (indices.length) {
        this.debug(`MeroLagani parsed index count: ${indices.length} (market_summary)`);
        return this.response(
          indices,
          'Loaded live index data from MeroLagani market_summary handler',
          summaryPayload.asOf,
          undefined,
          { rowCount: indices.length, indexSource: 'market_summary' }
        );
      }
    } catch (error) {
      this.debug(`MeroLagani market_summary index parse failed: ${getErrorMessage(error)}`);
    }

    try {
      const fallback = await this.fetchIndicesFromIndicesPage();
      const indices = fallback.indices;
      if (indices.length) {
        this.debug(`MeroLagani parsed index count: ${indices.length} (indices_page)`);
        return this.response(
          indices,
          'Loaded latest index data from MeroLagani Indices page',
          fallback.asOf,
          undefined,
          { rowCount: indices.length, indexSource: fallback.indexSource }
        );
      }
    } catch (error) {
      this.debug(`MeroLagani indices page parse failed: ${getErrorMessage(error)}`);
    }

    return createResponse({
      data: [],
      source: 'unavailable',
      provider: this.name,
      isLive: false,
      success: false,
      message: 'MeroLagani index data is unavailable from market_summary and Indices page',
      meta: { rowCount: 0, indexSource: 'unavailable' },
    });
  }

  async getIndices(): Promise<MarketDataResponse<NormalizedNepseIndex[]>> {
    return this.getNepseIndex();
  }

  async getSubIndices(): Promise<MarketDataResponse<NormalizedNepseIndex[]>> {
    const response = await this.getNepseIndex();
    return {
      ...response,
      data: (response.data || []).filter((index) => !index.name.toLowerCase().includes('nepse')),
      message: response.data?.length ? 'Loaded MeroLagani sub-indices' : response.message,
    };
  }

  async getStockBySymbol(symbol: string): Promise<MarketDataResponse<NormalizedMarketStock | null>> {
    const market = await this.fetchLiveMarket();
    const quote = market.rows.find((row) => row.symbol === symbol.toUpperCase()) || null;
    return this.response(
      quote,
      quote ? `Loaded ${symbol.toUpperCase()} from MeroLagani live table` : `${symbol.toUpperCase()} not found in MeroLagani live table`,
      market.asOf,
      Boolean(quote)
    );
  }

  async getStockHistory(symbol: string): Promise<MarketDataResponse<NormalizedStockHistoryPoint[]>> {
    return createResponse({
      data: [],
      source: 'unavailable',
      provider: this.name,
      isLive: false,
      success: false,
      message: `MeroLagani live table does not provide history for ${symbol.toUpperCase()}`,
    });
  }

  async getMarketStatus(): Promise<MarketDataResponse<NormalizedMarketSummary>> {
    return this.getMarketSummary();
  }

  async getProviderStatus(): Promise<MarketDataResponse<Record<string, unknown>>> {
    const market = await this.fetchLiveMarket();
    const index = await this.getNepseIndex().catch(() => null);
    return this.response(
      {
        provider: this.name,
        ok: market.rows.length > 0,
        rowCount: market.rows.length,
        expectedMinimumRows: 200,
        indexCount: Array.isArray(index?.data) ? index.data.length : 0,
        lastUpdated: market.asOf,
      },
      'Loaded MeroLagani provider status',
      market.asOf,
      undefined,
      this.marketMeta(market, {
        summarySource: 'computed_from_live_rows',
        indexSource: Array.isArray(index?.data) && index.data.length ? (index.meta?.indexSource as string) || 'market_summary' : 'unavailable',
      })
    );
  }

  getSourceUrl(): string {
    return this.liveUrl;
  }

  private async fetchLiveMarket(): Promise<ParsedMarket> {
    if (this.cachedMarket && this.cachedMarket.expiresAt > Date.now()) {
      return this.cachedMarket.market;
    }

    let lastError: unknown;
    for (let attempt = 1; attempt <= this.retryCount; attempt += 1) {
      try {
        const response = await this.client.get<string>(this.liveUrl);
        this.debug(`MeroLagani latestmarket HTML length: ${response.data.length}`);
        const market = this.parseHtml(response.data);
        if (!market.rows.length) {
          throw new Error('MeroLagani live table returned no parseable rows');
        }
        this.debugMarket(market);
        this.cachedMarket = {
          expiresAt: Date.now() + this.cacheTtlSeconds() * 1000,
          market,
        };
        return market;
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError;
  }

  private parseHtml(html: string): ParsedMarket {
    const $ = cheerio.load(html);
    const bodyText = $('body').text().replace(/\s+/g, ' ');
    const asOfText = bodyText.match(/As of\s+(\d{4}\/\d{2}\/\d{2}\s+\d{2}:\d{2}:\d{2})/i)?.[1];
    const asOf = asOfText ? parseKathmanduDateTime(asOfText) : new Date().toISOString();
    const tableRows = this.parseLiveTables($, asOf);
    const textRows = this.parseLiveTradingText($, asOf);
    const rows = this.uniqueRows([...tableRows, ...textRows]);
    return {
      rows,
      asOf,
      htmlLength: html.length,
      tableRowCount: tableRows.length,
      textRowCount: textRows.length,
      rawRowCount: tableRows.length + textRows.length,
    };
  }

  private parseLiveTables($: cheerio.CheerioAPI, asOf: string): NormalizedMarketStock[] {
    const rows: NormalizedMarketStock[] = [];

    $('table').each((_, table) => {
      const tableText = $(table).text().replace(/\s+/g, ' ').toLowerCase();
      if (!tableText.includes('symbol') || !tableText.includes('ltp') || !tableText.includes('qty')) return;
      if (tableText.includes('turnover') && !tableText.includes('pclose') && !tableText.includes('diff')) return;

      $(table)
        .find('tr')
        .each((__, tr) => {
          const cells = $(tr)
            .find('td')
            .map((___, td) => $(td).text().trim())
            .get()
            .filter(Boolean);
          const quote = this.cellsToQuote(cells, asOf);
          if (quote) rows.push(quote);
        });
    });

    return this.uniqueRows(rows);
  }

  private cellsToQuote(cells: string[], asOf: string): NormalizedMarketStock | null {
    if (cells.length < 7) return null;
    const symbol = cells[0].replace(/[^A-Z0-9]/gi, '').toUpperCase();
    if (!symbol || symbol === 'SYMBOL') return null;

    const ltp = toNumber(cells[1]);
    if (ltp <= 0) return null;

    const changePercent = toNumber(cells[2]);
    const open = toNumber(cells[3], ltp);
    const high = toNumber(cells[4], ltp);
    const low = toNumber(cells[5], ltp);
    const volume = toNumber(cells[6]);
    const previousClose = toNumber(cells[7], ltp);
    const change = toNumber(cells[8], previousClose > 0 ? ltp - previousClose : 0);
    const turnover = Number((ltp * volume).toFixed(2));

    return {
      symbol,
      companyName: symbol,
      sector: this.detectSector(symbol) || 'Others',
      ltp,
      open,
      high,
      low,
      change,
      changePercent,
      difference: change,
      volume,
      previousClose,
      turnover,
      lastUpdated: asOf,
      openPrice: open,
      highPrice: high,
      lowPrice: low,
      lastUpdatedPrice: ltp,
      closingPrice: previousClose,
      totalVolume: volume,
      totalTradedValue: turnover,
      provider: this.name,
      source: 'live',
    };
  }

  private parseLiveTradingText($: cheerio.CheerioAPI, asOf: string): NormalizedMarketStock[] {
    const lines = $('body')
      .text()
      .split(/\r?\n/)
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    const headerIndex = lines.findIndex((line) => {
      const normalized = line.toLowerCase();
      return normalized.includes('symbol') && normalized.includes('ltp') && normalized.includes('qty') && normalized.includes('pclose');
    });
    if (headerIndex < 0) return [];

    const rows: NormalizedMarketStock[] = [];
    for (const line of lines.slice(headerIndex + 1)) {
      const lower = line.toLowerCase();
      if (
        lower.startsWith('gainers') ||
        lower.startsWith('losers') ||
        lower.startsWith('top turnovers') ||
        lower.startsWith('top sectors') ||
        lower.startsWith('indices') ||
        lower.startsWith('latest stock quotes') ||
        lower.startsWith('view more')
      ) {
        break;
      }

      const quote = this.lineToQuote(line, asOf);
      if (quote) rows.push(quote);
    }

    return rows;
  }

  private lineToQuote(line: string, asOf: string): NormalizedMarketStock | null {
    const match = line.match(/^([A-Z][A-Z0-9]{1,18})\s+(.+)$/);
    if (!match) return null;
    const symbol = match[1].toUpperCase();
    if (['SYMBOL', 'MARKET', 'LATEST', 'GAINERS', 'LOSERS'].includes(symbol)) return null;

    const values = match[2].match(/-?\d[\d,]*(?:\.\d+)?%?/g) || [];
    if (values.length < 6) return null;

    const [ltpRaw, changePercentRaw, openRaw, highRaw, lowRaw, volumeRaw, previousCloseRaw, diffRaw] = values;
    const ltp = toNumber(ltpRaw);
    if (ltp <= 0) return null;

    const changePercent = toNumber(changePercentRaw);
    const open = toNumber(openRaw, ltp);
    const high = toNumber(highRaw, ltp);
    const low = toNumber(lowRaw, ltp);
    const volume = toNumber(volumeRaw);
    const previousClose = toNumber(previousCloseRaw, changePercent !== 0 ? ltp / (1 + changePercent / 100) : ltp);
    const change = toNumber(diffRaw, previousClose > 0 ? ltp - previousClose : 0);
    const turnover = Number((ltp * volume).toFixed(2));

    return {
      symbol,
      companyName: symbol,
      sector: this.detectSector(symbol) || 'Others',
      ltp,
      open,
      high,
      low,
      change,
      changePercent,
      difference: change,
      volume,
      previousClose,
      turnover,
      lastUpdated: asOf,
      openPrice: open,
      highPrice: high,
      lowPrice: low,
      lastUpdatedPrice: ltp,
      closingPrice: previousClose,
      totalVolume: volume,
      totalTradedValue: turnover,
      provider: this.name,
      source: 'live',
    };
  }

  private buildSummary(market: ParsedMarket): NormalizedMarketSummary {
    const totalVolume = market.rows.reduce((sum, row) => sum + row.volume, 0);
    const totalTurnover = market.rows.reduce((sum, row) => sum + row.turnover, 0);
    const advancers = market.rows.filter((row) => row.changePercent > 0).length;
    const decliners = market.rows.filter((row) => row.changePercent < 0).length;

    return {
      totalVolume,
      totalTurnover,
      totalTransactions: undefined,
      advancers,
      decliners,
      unchanged: Math.max(0, market.rows.length - advancers - decliners),
      turnoverEstimated: true,
      transactionsEstimated: false,
      estimatedFields: ['totalTurnover'],
      summarySource: 'computed_from_live_rows',
      isMarketOpen: isMarketOpenNow(),
      lastUpdated: market.asOf,
    };
  }

  private response<T>(
    data: T,
    message: string,
    lastUpdated?: string,
    success?: boolean,
    meta?: Record<string, unknown>
  ): MarketDataResponse<T> {
    return createResponse({
      data,
      source: 'live',
      provider: this.name,
      isLive: isMarketOpenNow(),
      success,
      message,
      lastUpdated,
      meta,
    });
  }

  private uniqueRows(rows: NormalizedMarketStock[]): NormalizedMarketStock[] {
    const bySymbol = new Map<string, NormalizedMarketStock>();
    rows.forEach((row) => {
      if (!bySymbol.has(row.symbol)) bySymbol.set(row.symbol, row);
    });
    return [...bySymbol.values()];
  }

  private cacheTtlSeconds(): number {
    const ttl = Number(process.env.MARKET_CACHE_TTL_SECONDS || 30);
    return Number.isFinite(ttl) && ttl > 0 ? ttl : 30;
  }

  private async fetchMarketSummaryPayload(): Promise<{ payload: unknown; asOf: string }> {
    if (this.cachedSummaryPayload && this.cachedSummaryPayload.expiresAt > Date.now()) {
      return this.cachedSummaryPayload;
    }

    const summaryUrl = this.getMarketSummaryUrl();
    let lastError: unknown;
    for (let attempt = 1; attempt <= this.retryCount; attempt += 1) {
      try {
        const response = await this.client.get<string | object>(summaryUrl, {
          headers: {
            Accept: 'application/json,text/plain,*/*',
            Referer: 'https://merolagani.com/MarketSummary.aspx',
            'X-Requested-With': 'XMLHttpRequest',
          },
        });
        const payload = this.parseSummaryPayload(response.data);
        const asOf = this.extractPayloadTimestamp(payload) || new Date().toISOString();
        const cached = {
          payload,
          asOf,
          expiresAt: Date.now() + this.cacheTtlSeconds() * 1000,
        };
        this.cachedSummaryPayload = cached;
        return cached;
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError;
  }

  private getMarketSummaryUrl(): string {
    try {
      return new URL('/handlers/webrequesthandler.ashx?type=market_summary', this.liveUrl).toString();
    } catch {
      return 'https://merolagani.com/handlers/webrequesthandler.ashx?type=market_summary';
    }
  }

  private async fetchMarketSummaryHtml(): Promise<{ html: string; asOf: string }> {
    const summaryUrl = this.getMarketSummaryPageUrl();
    const response = await this.client.get<string>(summaryUrl, {
      headers: {
        Accept: 'text/html,application/xhtml+xml',
        Referer: 'https://merolagani.com/',
      },
    });
    const html = response.data;
    const $ = cheerio.load(html);
    const bodyText = $('body').text().replace(/\s+/g, ' ');
    const asOfText =
      bodyText.match(/Market Summary As of\s+(\d{4}\/\d{1,2}\/\d{1,2}\s+\d{1,2}:\d{2}:\d{2})/i)?.[1] ||
      bodyText.match(/Indices As of\s+(\d{4}\/\d{1,2}\/\d{1,2}\s+\d{1,2}:\d{2}:\d{2})/i)?.[1];
    return { html, asOf: asOfText ? parseKathmanduDateTime(asOfText) : new Date().toISOString() };
  }

  private getMarketSummaryPageUrl(): string {
    try {
      return new URL('/MarketSummary.aspx', this.liveUrl).toString();
    } catch {
      return 'https://merolagani.com/MarketSummary.aspx';
    }
  }

  private async fetchIndicesPage(): Promise<{ html: string; asOf: string }> {
    const indicesUrl = this.getIndicesUrl();
    const response = await this.client.get<string>(indicesUrl, {
      headers: {
        Accept: 'text/html,application/xhtml+xml',
        Referer: 'https://merolagani.com/',
      },
    });
    const html = response.data;
    const $ = cheerio.load(html);
    const body = $('body').text();
    const latestLine = body
      .split(/\r?\n/)
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .find((line) => /^1\s+\d{4}\/\d{1,2}\/\d{1,2}\s+/.test(line));
    const collapsed = body.replace(/\s+/g, ' ');
    const dateText =
      latestLine?.match(/^1\s+(\d{4}\/\d{1,2}\/\d{1,2})/)?.[1] ||
      collapsed.match(/#\s+Date\s+\(AD\).*?\b1\s+(\d{4}\/\d{1,2}\/\d{1,2})/i)?.[1];
    return { html, asOf: dateText ? parseKathmanduDateTime(`${dateText} 15:00:00`) : new Date().toISOString() };
  }

  private async fetchIndicesFromIndicesPage(): Promise<{
    indices: NormalizedNepseIndex[];
    asOf: string;
    indexSource: 'indices_page';
  }> {
    if (this.cachedIndices && this.cachedIndices.expiresAt > Date.now()) {
      return {
        indices: this.cachedIndices.indices,
        asOf: this.cachedIndices.asOf,
        indexSource: this.cachedIndices.indexSource,
      };
    }

    const initial = await this.fetchIndicesPage();
    const hiddenFields = this.extractHiddenFields(initial.html);
    const options = this.extractIndexOptions(initial.html).filter((option) => option.value !== '1');
    const cookieHeader = this.extractCookieHeader(initial.html);
    const defaultIndex = this.extractIndicesFromIndicesPage(initial.html, initial.asOf, 'NEPSE');
    const postedOptions = options.filter((option) => option.value !== '58');

    const posted = await Promise.all(
      postedOptions.map(async (option) => {
        try {
          const html = await this.postIndexFilter(option, hiddenFields, cookieHeader);
          return this.extractIndicesFromIndicesPage(html, initial.asOf, this.normalizeIndexName(option.label))[0] || null;
        } catch (error) {
          this.debug(`MeroLagani sub-index fetch failed for ${option.label}: ${getErrorMessage(error)}`);
          return null;
        }
      })
    );

    const indices = this.uniqueIndices([...defaultIndex, ...(posted.filter(Boolean) as NormalizedNepseIndex[])]);
    const cached = {
      indices,
      asOf: initial.asOf,
      indexSource: 'indices_page' as const,
      expiresAt: Date.now() + this.cacheTtlSeconds() * 1000,
    };
    this.cachedIndices = cached;
    this.debug(`MeroLagani parsed index count: ${indices.length} (indices_page postbacks)`);
    return cached;
  }

  private async postIndexFilter(
    option: IndexOption,
    hiddenFields: Record<string, string>,
    cookieHeader?: string
  ): Promise<string> {
    const body = new URLSearchParams();
    Object.entries(hiddenFields).forEach(([key, value]) => body.set(key, value));
    body.set('__EVENTTARGET', 'ctl00$ContentPlaceHolder1$lbtnSearchIndices');
    body.set('__EVENTARGUMENT', '');
    body.set('ctl00$ContentPlaceHolder1$ddlIndexFilter', option.value);
    body.set('ctl00$ContentPlaceHolder1$txtDateFrom', '');
    body.set('ctl00$ContentPlaceHolder1$txtDateTo', '');

    const response = await this.client.post<string>(this.getIndicesUrl(), body.toString(), {
      headers: {
        Accept: 'text/html,application/xhtml+xml',
        'Content-Type': 'application/x-www-form-urlencoded',
        Referer: this.getIndicesUrl(),
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      },
    });

    return response.data;
  }

  private extractHiddenFields(html: string): Record<string, string> {
    const fields: Record<string, string> = {};
    const regex = /<input[^>]+type=["']hidden["'][^>]*>/gi;
    const nameRegex = /name=["']([^"']+)["']/i;
    const valueRegex = /value=["']([^"']*)["']/i;
    for (const match of html.matchAll(regex)) {
      const input = match[0];
      const name = input.match(nameRegex)?.[1];
      if (!name) continue;
      fields[name] = input.match(valueRegex)?.[1] || '';
    }
    return fields;
  }

  private extractIndexOptions(html: string): IndexOption[] {
    const options: IndexOption[] = [];
    const regex = /<option[^>]*value=["']([^"']+)["'][^>]*>(.*?)<\/option>/gis;
    for (const match of html.matchAll(regex)) {
      const label = match[2].replace(/<[^>]+>/g, '').trim();
      if (!label) continue;
      options.push({ value: match[1], label });
    }
    return options;
  }

  private extractCookieHeader(_html: string): string | undefined {
    return undefined;
  }

  private getIndicesUrl(): string {
    try {
      return new URL('/Indices.aspx', this.liveUrl).toString();
    } catch {
      return 'https://merolagani.com/Indices.aspx';
    }
  }

  private parseSummaryPayload(data: string | object): unknown {
    if (typeof data !== 'string') return data;
    const trimmed = data.trim();
    if (!trimmed) throw new Error('MeroLagani market_summary handler returned an empty response');
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed;
    }
  }

  private extractPayloadTimestamp(payload: unknown): string | null {
    const text = typeof payload === 'string' ? payload : JSON.stringify(payload);
    const asOfText =
      text.match(/As of\s+(\d{4}\/\d{1,2}\/\d{1,2}\s+\d{1,2}:\d{2}:\d{2})/i)?.[1] ||
      text.match(/(\d{4}\/\d{1,2}\/\d{1,2}\s+\d{1,2}:\d{2}:\d{2})/)?.[1] ||
      text.match(/(\d{4}-\d{1,2}-\d{1,2}\s+\d{1,2}:\d{2}:\d{2})/)?.[1];
    return asOfText ? parseKathmanduDateTime(asOfText) : null;
  }

  private extractSummary(payload: unknown, fallbackDate: string): Partial<NormalizedMarketSummary> {
    const indices = this.extractIndices(payload, fallbackDate);
    const nepseIndex = indices.find((index) => index.name.toLowerCase().includes('nepse')) || indices[0];
    const records = this.collectObjects(payload);
    const officialSummary = records.find((record) =>
      this.hasAnyValue(record, [
        'totalTurnover',
        'turnover',
        'totalVolume',
        'volume',
        'totalTransactions',
        'transactions',
        'advancers',
        'decliners',
      ])
    );

    return {
      ...(nepseIndex
        ? {
            nepseIndex: nepseIndex.value,
            indexChange: nepseIndex.change,
            indexChangePercent: nepseIndex.changePercent,
          }
        : {}),
      ...(officialSummary
        ? {
            totalVolume: this.readNumber(officialSummary, ['totalVolume', 'volume', 'totalTradedShares']),
            totalTurnover: this.readNumber(officialSummary, ['totalTurnover', 'turnover', 'totalAmount', 'totalTradedAmount']),
            totalTransactions: this.readNumber(officialSummary, ['totalTransactions', 'transactions', 'totalTrades']),
            advancers: this.readNumber(officialSummary, ['advancers', 'gainers', 'advanced']),
            decliners: this.readNumber(officialSummary, ['decliners', 'losers', 'declined']),
            unchanged: this.readNumber(officialSummary, ['unchanged', 'neutral']),
          }
        : {}),
      lastUpdated: fallbackDate,
    };
  }

  private extractSummaryFromMarketSummaryPage(html: string, fallbackDate: string): Partial<NormalizedMarketSummary> {
    const $ = cheerio.load(html);
    const text = $('body').text().replace(/\s+/g, ' ');
    const indices = this.extractIndicesFromMarketSummaryPage(html, fallbackDate);
    const nepseIndex = indices.find((index) => index.name.toLowerCase().includes('nepse')) || indices[0];

    const readLabeledNumber = (labels: string[]) => {
      for (const label of labels) {
        const pattern = new RegExp(`${label}\\s*:?\\s*(-?\\d[\\d,]*(?:\\.\\d+)?)`, 'i');
        const match = text.match(pattern);
        if (match) return toNumber(match[1]);
      }
      return undefined;
    };

    return {
      ...(nepseIndex
        ? {
            nepseIndex: nepseIndex.value,
            indexChange: nepseIndex.change,
            indexChangePercent: nepseIndex.changePercent,
          }
        : {}),
      totalVolume: readLabeledNumber(['Total Traded Shares', 'Total Volume', 'Volume']),
      totalTurnover: readLabeledNumber(['Total Turnover', 'Turnover']),
      totalTransactions: readLabeledNumber(['Total Transactions', 'Transactions']),
      advancers: readLabeledNumber(['Advancers', 'Advanced', 'Gainers']),
      decliners: readLabeledNumber(['Decliners', 'Declined', 'Losers']),
      unchanged: readLabeledNumber(['Unchanged', 'Neutral']),
      lastUpdated: fallbackDate,
    };
  }

  private hasSummaryMetrics(summary: Partial<NormalizedMarketSummary>): boolean {
    return Boolean(
      summary.nepseIndex ||
        summary.totalVolume ||
        summary.totalTurnover ||
        summary.totalTransactions ||
        summary.advancers ||
        summary.decliners
    );
  }

  private extractIndices(payload: unknown, fallbackDate: string): NormalizedNepseIndex[] {
    const records = this.collectObjects(payload);
    const indices = records
      .map((record) => {
        const name = String(
          this.readValue(record, ['name', 'n', 'indexName', 'index', 'sector', 'title', 'i']) || ''
        ).trim();
        const lowerName = name.toLowerCase();
        const value = this.readNumber(record, ['value', 'indexValue', 'currentValue', 'current', 'ltp', 'close', 'c', 'v']);
        const looksLikeIndex =
          lowerName.includes('nepse') ||
          lowerName.includes('sensitive') ||
          lowerName.includes('float') ||
          lowerName.includes('banking') ||
          lowerName.includes('hydropower') ||
          lowerName.includes('finance') ||
          lowerName.includes('microfinance') ||
          lowerName.includes('insurance') ||
          lowerName.includes('manufacturing') ||
          lowerName.includes('trading') ||
          lowerName.includes('hotel') ||
          lowerName.includes('investment') ||
          lowerName.includes('mutual fund') ||
          lowerName.includes('others');

        if (!looksLikeIndex || value <= 0 || value > 100_000) return null;

        return {
          name: lowerName === 'nepse' ? 'NEPSE Index' : name,
          value,
          change: this.readNumber(record, ['change', 'absoluteChange', 'pointChange', 'diff', 'difference', 'd', 'ch']),
          changePercent: this.readNumber(record, [
            'changePercent',
            'percentageChange',
            'percentChange',
            'percentage',
            'perChange',
            'pc',
            'pct',
          ]),
          lastUpdated: this.extractPayloadTimestamp(record) || fallbackDate,
          provider: this.name,
          source: 'live',
        } satisfies NormalizedNepseIndex;
      })
      .filter(Boolean) as NormalizedNepseIndex[];

    const unique = new Map<string, NormalizedNepseIndex>();
    indices.forEach((index) => {
      const key = index.name.toLowerCase();
      if (!unique.has(key)) unique.set(key, index);
    });

    return [...unique.values()].sort((a, b) => {
      if (a.name.toLowerCase().includes('nepse')) return -1;
      if (b.name.toLowerCase().includes('nepse')) return 1;
      return a.name.localeCompare(b.name);
    });
  }

  private extractIndicesFromIndicesPage(
    html: string,
    fallbackDate: string,
    indexName = 'NEPSE'
  ): NormalizedNepseIndex[] {
    const $ = cheerio.load(html);
    const body = $('body').text();
    const lines = body
      .split(/\r?\n/)
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    const latestLine = lines.find((line) => /^1\s+\d{4}\/\d{1,2}\/\d{1,2}\s+/.test(line));
    const collapsed = body.replace(/\s+/g, ' ');
    const match =
      latestLine?.match(
        /^1\s+(\d{4}\/\d{1,2}\/\d{1,2})\s+(-?\d[\d,]*(?:\.\d+)?)\s+(-?\d[\d,]*(?:\.\d+)?)\s+(-?\d[\d,]*(?:\.\d+)?)%?/
      ) ||
      collapsed.match(
        /#\s+Date\s+\(AD\)\s+Index Value\s+Absolute Change\s+Percentage Change\s+1\s+(\d{4}\/\d{1,2}\/\d{1,2})\s+(-?\d[\d,]*(?:\.\d+)?)\s+(-?\d[\d,]*(?:\.\d+)?)\s+(-?\d[\d,]*(?:\.\d+)?)%?/i
      ) ||
      collapsed.match(
        /\b1\s+(\d{4}\/\d{1,2}\/\d{1,2})\s+(-?\d[\d,]*(?:\.\d+)?)\s+(-?\d[\d,]*(?:\.\d+)?)\s+(-?\d[\d,]*(?:\.\d+)?)%?/
      );
    if (!match) return [];

    const [, dateText, value, change, changePercent] = match;
    return [
      {
        name: this.normalizeIndexName(indexName),
        value: toNumber(value),
        change: toNumber(change),
        changePercent: toNumber(changePercent),
        lastUpdated: parseKathmanduDateTime(`${dateText} 15:00:00`) || fallbackDate,
        provider: this.name,
        source: 'live',
      },
    ];
  }

  private normalizeIndexName(name: string): string {
    const trimmed = name.trim();
    if (!trimmed || trimmed === 'Nepse1') return 'NEPSE';
    if (trimmed === 'NEPSE Index') return 'NEPSE';
    if (trimmed === 'Manu.and Pro.') return 'Manufacturing And Processing';
    return trimmed;
  }

  private uniqueIndices(indices: NormalizedNepseIndex[]): NormalizedNepseIndex[] {
    const unique = new Map<string, NormalizedNepseIndex>();
    indices.forEach((index) => {
      const key = this.normalizeIndexName(index.name).toLowerCase();
      if (!unique.has(key)) unique.set(key, { ...index, name: this.normalizeIndexName(index.name) });
    });

    const order = [
      'nepse',
      'sensitive',
      'float',
      'sen. float',
      'banking',
      'trading',
      'hotels and tourism',
      'development bank',
      'hydropower',
      'finance',
      'microfinance',
      'non-life insurance',
      'life insurance',
      'manufacturing and processing',
      'others',
      'mutual fund',
      'investment',
    ];

    return [...unique.values()].sort((a, b) => {
      const aOrder = order.indexOf(a.name.toLowerCase());
      const bOrder = order.indexOf(b.name.toLowerCase());
      if (aOrder !== -1 || bOrder !== -1) return (aOrder === -1 ? 999 : aOrder) - (bOrder === -1 ? 999 : bOrder);
      return a.name.localeCompare(b.name);
    });
  }

  private extractIndicesFromMarketSummaryPage(html: string, fallbackDate: string): NormalizedNepseIndex[] {
    const $ = cheerio.load(html);
    const lines = $('body')
      .text()
      .split(/\r?\n/)
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    const names = [
      'NEPSE',
      'NEPSE Index',
      'Sensitive',
      'Float',
      'Sen. Float',
      'Banking',
      'Trading',
      'Hotels And Tourism',
      'Development Bank',
      'Hydropower',
      'Finance',
      'Microfinance',
      'Non-Life Insurance',
      'Life Insurance',
      'Manufacturing And Processing',
      'Manu.and Pro.',
      'Others',
      'Mutual Fund',
      'Investment',
    ];

    const indices = lines
      .map((line) => {
        const name = names.find((candidate) => line.toLowerCase().startsWith(candidate.toLowerCase()));
        if (!name) return null;
        const rest = line.slice(name.length).trim();
        const values = rest.match(/-?\d[\d,]*(?:\.\d+)?%?/g) || [];
        if (values.length < 3) return null;
        return {
          name: name === 'Manu.and Pro.' ? 'Manufacturing And Processing' : name.replace('NEPSE Index', 'NEPSE'),
          value: toNumber(values[0]),
          change: toNumber(values[1]),
          changePercent: toNumber(values[2]),
          lastUpdated: fallbackDate,
          provider: this.name,
          source: 'live',
        } satisfies NormalizedNepseIndex;
      })
      .filter(Boolean) as NormalizedNepseIndex[];

    const unique = new Map<string, NormalizedNepseIndex>();
    indices.forEach((index) => {
      if (!unique.has(index.name)) unique.set(index.name, index);
    });
    return [...unique.values()];
  }

  private collectObjects(value: unknown, depth = 0): Record<string, unknown>[] {
    if (!value || depth > 8) return [];
    if (Array.isArray(value)) return value.flatMap((item) => this.collectObjects(item, depth + 1));
    if (typeof value !== 'object') return [];

    const record = value as Record<string, unknown>;
    return [record, ...Object.values(record).flatMap((item) => this.collectObjects(item, depth + 1))];
  }

  private hasAnyValue(record: Record<string, unknown>, keys: string[]): boolean {
    return keys.some((key) => this.readValue(record, [key]) !== undefined);
  }

  private readValue(record: Record<string, unknown>, keys: string[]): unknown {
    for (const key of keys) {
      if (record[key] !== undefined && record[key] !== null) return record[key];
      const actualKey = Object.keys(record).find((candidate) => candidate.toLowerCase() === key.toLowerCase());
      if (actualKey && record[actualKey] !== undefined && record[actualKey] !== null) return record[actualKey];
    }
    return undefined;
  }

  private readNumber(record: Record<string, unknown>, keys: string[], fallback = 0): number {
    return toNumber(this.readValue(record, keys), fallback);
  }

  private marketMeta(
    market: ParsedMarket,
    extra: Record<string, unknown> = {}
  ): Record<string, unknown> {
    return {
      rowCount: market.rows.length,
      expectedMinimumRows: 200,
      rawRowCount: market.rawRowCount,
      tableRowCount: market.tableRowCount,
      textRowCount: market.textRowCount,
      htmlLength: market.htmlLength,
      marketTimestamp: market.asOf,
      ...extra,
    };
  }

  private debug(message: string) {
    if (process.env.NODE_ENV === 'production') return;
    console.info(message);
  }

  private debugMarket(market: ParsedMarket) {
    if (process.env.NODE_ENV === 'production') return;
    const first = market.rows.slice(0, 3).map((row) => row.symbol).join(', ');
    const last = market.rows.slice(-3).map((row) => row.symbol).join(', ');
    console.info(`MeroLagani parsed live rows: ${market.rows.length}`);
    console.info(`MeroLagani raw table/text row counts: ${market.tableRowCount}/${market.textRowCount}`);
    console.info(`MeroLagani first 3 parsed symbols: ${first || 'none'}`);
    console.info(`MeroLagani last 3 parsed symbols: ${last || 'none'}`);
    console.info(`MeroLagani market timestamp: ${market.asOf}`);
  }

  private debugSummary(summarySource: string, indexSource: string, summary: NormalizedMarketSummary) {
    if (process.env.NODE_ENV === 'production') return;
    console.info(`MeroLagani summary source: ${summarySource}; index source: ${indexSource}`);
    console.info(
      `MeroLagani summary values: volume=${summary.totalVolume ?? 'N/A'}, turnover=${summary.totalTurnover ?? 'N/A'}, transactions=${summary.totalTransactions ?? 'N/A'}`
    );
  }

  private detectSector(symbol: string): string {
    const sectorMap: Record<string, string> = {
      NABIL: 'Commercial Bank',
      ADBL: 'Commercial Bank',
      EBL: 'Commercial Bank',
      GBIME: 'Commercial Bank',
      KBL: 'Commercial Bank',
      NICA: 'Commercial Bank',
      NMB: 'Commercial Bank',
      PRVU: 'Commercial Bank',
      SANIMA: 'Commercial Bank',
      NLIC: 'Life Insurance',
      LICN: 'Life Insurance',
      NRIC: 'Non-Life Insurance',
      AHPC: 'Hydropower',
      API: 'Hydropower',
      CHCL: 'Hydropower',
      NHPC: 'Hydropower',
      UPPER: 'Hydropower',
      HDL: 'Manufacturing',
      SHIVM: 'Manufacturing',
      NTC: 'Others',
      GLBSL: 'Microfinance',
      NFS: 'Finance',
    };
    return sectorMap[symbol] || 'Others';
  }
}
