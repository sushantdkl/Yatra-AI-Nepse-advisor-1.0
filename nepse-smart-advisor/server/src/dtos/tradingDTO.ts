export interface TradeRequestDTO {
  userId?: string;
  symbol: string;
  quantity: number;
}

export interface CompetitionCreateDTO {
  name: string;
  description?: string;
  startsAt?: string;
  endsAt?: string;
  startingBalance?: number;
}
