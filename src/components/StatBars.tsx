import React from 'react';
import { CarStats } from '../game/types';

interface StatBarsProps {
  stats: CarStats;
  compareStats?: CarStats | null;
}

const STAT_LABELS: Array<{ key: keyof CarStats; label: string }> = [
  { key: 'speed', label: 'Top Speed' },
  { key: 'acceleration', label: 'Acceleration' },
  { key: 'handling', label: 'Handling' },
  { key: 'braking', label: 'Braking' },
  { key: 'nitro', label: 'Nitro Power' },
];

export const StatBars: React.FC<StatBarsProps> = ({ stats, compareStats }) => {
  return (
    <div className="space-y-2.5">
      {STAT_LABELS.map(({ key, label }) => {
        const val = stats[key];
        const cmp = compareStats ? compareStats[key] : null;
        const delta = cmp !== null ? val - cmp : 0;

        return (
          <div key={key} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-medium">{label}</span>
              <div className="flex items-center gap-2 font-mono-num">
                {cmp !== null && delta !== 0 && (
                  <span
                    className={
                      delta > 0 ? 'text-emerald-400 text-[11px]' : 'text-rose-400 text-[11px]'
                    }
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </span>
                )}
                <span className="text-white font-semibold">{val}</span>
              </div>
            </div>
            <div className="h-2 bg-slate-800/90 rounded-sm overflow-hidden relative border border-white/5">
              {cmp !== null && (
                <div
                  className="absolute inset-y-0 left-0 bg-slate-500/40 transition-all duration-200"
                  style={{ width: `${cmp}%` }}
                />
              )}
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-200 relative"
                style={{ width: `${val}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
