// Response DTOs
export interface SectorResponse {
  name: string;
  stockCount: number;
  averageChange: number;
  marketCap: number;
}

export interface SectorDetailResponse {
  name: string;
  stocks: any[];
  performance: {
    change: number;
    marketCap: number;
    volume: number;
  };
  timestamp: Date;
}

export interface SectorOverviewResponse {
  sectors: SectorResponse[];
  timestamp: Date;
}
