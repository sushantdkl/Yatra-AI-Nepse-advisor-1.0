import axios from 'axios';

export interface AlphaStockData {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  sector: string;
}

// Fetch from NepseAlpha if available
export const fetchNepseAlphaData = async (): Promise<AlphaStockData[]> => {
  try {
    const endpoints = [
      'https://api.nepsealpha.com/api/stocks',
      'https://nepsealpha.com/api/stocks',
      'https://www.nepsealpha.com/api/stocks',
    ];

    for (const endpoint of endpoints) {
      try {
        const response = await axios.get(endpoint, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          },
          timeout: 8000,
        });

        const stocks: AlphaStockData[] = [];

        const data = Array.isArray(response.data) ? response.data : response.data?.data || [];
        
        if (Array.isArray(data) && data.length > 0) {
          data.forEach((item: any) => {
            try {
              const symbol = item.symbol?.toUpperCase();
              const price = item.price || item.ltp || 0;
              
              if (symbol && price > 0) {
                stocks.push({
                  symbol,
                  name: item.name || symbol,
                  price,
                  change: item.change || 0,
                  changePercent: item.changePercent || 0,
                  volume: item.volume || 0,
                  sector: item.sector || '',
                });
              }
            } catch (err) {
              // skip
            }
          });

          if (stocks.length > 0) {
            console.log(`Fetched ${stocks.length} stocks from NepseAlpha`);
            return stocks;
          }
        }
      } catch (err) {
        // Try next endpoint
        continue;
      }
    }

    return [];
  } catch (err) {
    console.error('Error fetching NepseAlpha data:', err instanceof Error ? err.message : err);
    return [];
  }
};
