// Request DTOs
export interface AddToWatchlistRequest {
  symbol: string;
}

export interface RemoveFromWatchlistRequest {
  symbol: string;
}

// Response DTOs
export interface WatchlistResponse {
  _id: string;
  userId: string;
  symbol: string;
  addedAt: Date;
}

export interface WatchlistWithPricesResponse {
  symbols: string[];
  prices: any[];
  count: number;
}
