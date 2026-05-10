import React, { useEffect, useState } from 'react';
import stockService from '../../services/stockService';

interface Props {
  symbol: string;
}

const FundamentalAnalysis: React.FC<Props> = ({ symbol }) => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const load = async () => {
      const res = await stockService.getFundamentals(symbol);
      setData(res);
    };
    load();
  }, [symbol]);

  if (!data) return <div className="h-40 bg-white/5 rounded-xl animate-pulse" />;

  const { fundamentals, sectorStats } = data;

  return (
    <div className="bg-[#0B1520] border border-white/10 rounded-xl p-4 text-sm">
      <div className="font-semibold mb-2">Fundamentals</div>
      <table className="w-full text-xs text-left">
        <tbody>
          <tr>
            <td className="py-1 text-gray-400">P/E</td>
            <td>{fundamentals.pe}</td>
            <td className="text-gray-500">Sector avg: {sectorStats.avgPe}</td>
          </tr>
          <tr>
            <td className="py-1 text-gray-400">EPS</td>
            <td>{fundamentals.eps}</td>
            <td />
          </tr>
          <tr>
            <td className="py-1 text-gray-400">Dividend Yield</td>
            <td>{fundamentals.dividendYield}%</td>
            <td className="text-gray-500">Sector avg: {sectorStats.avgDividendYield}</td>
          </tr>
          <tr>
            <td className="py-1 text-gray-400">Book Value</td>
            <td>{fundamentals.bookValue}</td>
            <td />
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default FundamentalAnalysis;
