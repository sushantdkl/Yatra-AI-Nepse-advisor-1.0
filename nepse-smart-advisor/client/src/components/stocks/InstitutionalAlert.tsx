import React, { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import recommendationService from '../../services/recommendationService';
import { formatDate } from '../../utils/formatters';

interface Props {
  symbol: string;
}

const InstitutionalAlert: React.FC<Props> = ({ symbol }) => {
  const [active, setActive] = useState(false);
  const [lastActivity, setLastActivity] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const rec = await recommendationService.getBySymbol(symbol);
        setActive(!!rec.institutionalActivity);
        if (rec.generatedAt) {
          setLastActivity(rec.generatedAt);
        }
      } catch {
        setActive(false);
      }
    };
    load();
  }, [symbol]);

  if (!active) return null;

  return (
    <div className="relative flex items-start gap-2 bg-amber-900/40 border border-amber-500/60 text-xs text-amber-100 rounded-xl p-3">
      <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0 text-amber-300" />
      <div className="space-y-0.5">
        <div className="font-semibold">Institutional buying detected</div>
        <div className="text-[11px] text-amber-100/90">
          Significant activity from institutional brokers has been detected in recent sessions. Monitor liquidity
          and order book closely.
        </div>
        {lastActivity && (
          <div className="text-[10px] text-amber-200/80">
            Last activity: {formatDate(lastActivity)}
          </div>
        )}
      </div>
    </div>
  );
};

export default InstitutionalAlert;
