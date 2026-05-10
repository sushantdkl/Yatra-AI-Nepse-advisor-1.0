import { Floorsheet } from '../models/Floorsheet';

export const INSTITUTIONAL_BROKERS = [
  '58',
  '58A',
  '34',
  '34A',
  '45',
  '45A',
  '51',
  '51A',
  '28',
  '28A',
];

export interface InstitutionalData {
  detected: boolean;
  institutionalBuyPercent: number;
  totalVolume: number;
  institutionalVolume: number;
}

export const detectInstitutionalBuying = async (
  symbol: string,
  date: Date
): Promise<InstitutionalData> => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);

  const trades = await Floorsheet.find({
    symbol,
    date: { $gte: start, $lte: end },
  }).lean();

  const totalVolume = trades.reduce((sum, t) => sum + (t.quantity || 0), 0);
  const institutionalVolume = trades
    .filter((t) => INSTITUTIONAL_BROKERS.includes(String(t.buyerBroker)))
    .reduce((sum, t) => sum + (t.quantity || 0), 0);

  const institutionalBuyPercent = totalVolume
    ? (institutionalVolume / totalVolume) * 100
    : 0;

  return {
    detected: institutionalVolume > 0,
    institutionalBuyPercent,
    totalVolume,
    institutionalVolume,
  };
};

export const generateInstitutionalAlert = async (symbol: string): Promise<string> => {
  const today = new Date();
  const data = await detectInstitutionalBuying(symbol, today);

  if (!data.detected || data.institutionalBuyPercent < 20) {
    return '';
  }

  return `Significant institutional buying detected for ${symbol}: ${data.institutionalBuyPercent.toFixed(
    2
  )}% of today's volume.`;
};
