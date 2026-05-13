import axios from 'axios';
import * as cheerio from 'cheerio';

export interface NewsItem {
  title: string;
  summary: string;
  source: string;
  url?: string;
  publishedAt: string;
  category: string;
  relatedSymbols: string[];
}

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) YatraV2/2.0 Safari/537.36';

const fallbackNews: NewsItem[] = [
  {
    title: 'Live news temporarily unavailable',
    summary:
      'Yatra could not reach public market news sources right now. Market cards, AI insights, and virtual trading remain available with source-labeled data.',
    source: 'Yatra fallback',
    publishedAt: new Date().toISOString(),
    category: 'System',
    relatedSymbols: [],
  },
  {
    title: 'Educational note: compare signal, risk, and liquidity before virtual trades',
    summary:
      'Use Yatra AI signals as a learning aid. Check volume, source status, and risk score before placing a practice buy or sell order.',
    source: 'Yatra education',
    publishedAt: new Date().toISOString(),
    category: 'Education',
    relatedSymbols: [],
  },
];

const extractSymbols = (text: string) => {
  const matches = text.match(/\b[A-Z]{2,8}\b/g) || [];
  const ignored = new Set(['NEPSE', 'IPO', 'FPO', 'CEO', 'NPR', 'RS', 'EPS']);
  return Array.from(new Set(matches.filter((match) => !ignored.has(match)))).slice(0, 5);
};

const normalizeUrl = (url: string | undefined, base: string) => {
  if (!url) return undefined;
  try {
    return new URL(url, base).toString();
  } catch {
    return undefined;
  }
};

const parseRss = (xml: string, source: string): NewsItem[] => {
  const $ = cheerio.load(xml, { xmlMode: true });
  return $('item')
    .slice(0, 12)
    .map((_, item) => {
      const title = $(item).find('title').first().text().trim();
      const summary = $(item).find('description').first().text().replace(/<[^>]+>/g, '').trim();
      const url = $(item).find('link').first().text().trim();
      const publishedAt = $(item).find('pubDate').first().text().trim();
      return {
        title,
        summary,
        source,
        url,
        publishedAt: publishedAt ? new Date(publishedAt).toISOString() : new Date().toISOString(),
        category: 'Market News',
        relatedSymbols: extractSymbols(`${title} ${summary}`),
      };
    })
    .get()
    .filter((item) => item.title);
};

const parseNewsPage = (html: string, baseUrl: string, source: string): NewsItem[] => {
  const $ = cheerio.load(html);
  const seen = new Set<string>();
  const items: NewsItem[] = [];

  $('a').each((_, anchor) => {
    const title = $(anchor).text().replace(/\s+/g, ' ').trim();
    if (title.length < 24 || seen.has(title.toLowerCase())) return;
    const href = normalizeUrl($(anchor).attr('href'), baseUrl);
    seen.add(title.toLowerCase());
    items.push({
      title,
      summary: 'Open the source story for full details. Yatra shows this as public market-news context only.',
      source,
      url: href,
      publishedAt: new Date().toISOString(),
      category: 'Market News',
      relatedSymbols: extractSymbols(title),
    });
  });

  return items.slice(0, 12);
};

const fetchText = async (url: string) => {
  const response = await axios.get<string>(url, {
    timeout: 8000,
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/rss+xml,application/xml;q=0.9,*/*;q=0.8' },
    responseType: 'text',
  });
  return response.data;
};

export const getMarketNews = async (): Promise<{
  items: NewsItem[];
  source: 'live' | 'fallback' | 'unavailable';
  provider: string;
  message: string;
  lastUpdated: string;
}> => {
  const configured = (process.env.NEWS_RSS_URL || '').trim();
  const candidates = configured
    ? [{ url: configured, source: 'Configured RSS', type: 'rss' as const }]
    : [
        { url: 'https://www.sharesansar.com/rss', source: 'ShareSansar', type: 'rss' as const },
        { url: 'https://merolagani.com/NewsList.aspx', source: 'MeroLagani', type: 'html' as const },
      ];

  const errors: string[] = [];
  for (const candidate of candidates) {
    try {
      const body = await fetchText(candidate.url);
      const items =
        candidate.type === 'rss'
          ? parseRss(body, candidate.source)
          : parseNewsPage(body, candidate.url, candidate.source);
      if (items.length) {
        return {
          items,
          source: 'live',
          provider: candidate.source,
          message: `Loaded ${items.length} live market news items from ${candidate.source}`,
          lastUpdated: new Date().toISOString(),
        };
      }
      errors.push(`${candidate.source}: no news items parsed`);
    } catch (error: any) {
      errors.push(`${candidate.source}: ${error?.message || 'news fetch failed'}`);
    }
  }

  return {
    items: fallbackNews,
    source: 'fallback',
    provider: 'local',
    message: `Live news temporarily unavailable. ${errors.join(' | ')}`,
    lastUpdated: new Date().toISOString(),
  };
};
