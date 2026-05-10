// Request DTOs
export interface CreateRecommendationRequest {
  symbol: string;
  action: 'BUY' | 'SELL' | 'HOLD';
  reasoning: string;
  targetPrice?: number;
  confidence: number;
}

export interface UpdateRecommendationRequest {
  action?: 'BUY' | 'SELL' | 'HOLD';
  reasoning?: string;
  targetPrice?: number;
  confidence?: number;
}

// Response DTOs
export interface RecommendationResponse {
  _id: string;
  symbol: string;
  action: 'BUY' | 'SELL' | 'HOLD';
  reasoning: string;
  targetPrice?: number;
  confidence: number;
  technicalScore: number;
  fundamentalScore: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface TopRecommendationsResponse {
  recommendations: RecommendationResponse[];
  total: number;
}

export interface SectorRecommendationsResponse {
  sector: string;
  recommendations: RecommendationResponse[];
  averageScore: number;
}

export interface InstitutionalSignalsResponse {
  symbol: string;
  signal: string;
  strength: number;
  timestamp: Date;
}

export interface RefreshRecommendationsRequest {
  symbols?: string[];
}
