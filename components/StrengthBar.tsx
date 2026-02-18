
import React from 'react';

interface StrengthBarProps {
  percentage: number;
  combinations: number;
  entropyBits: number;
}

const StrengthBar: React.FC<StrengthBarProps> = ({ percentage, combinations, entropyBits }) => {
  const getColor = () => {
    if (percentage < 30) return 'bg-red-500';
    if (percentage < 60) return 'bg-yellow-500';
    if (percentage < 85) return 'bg-emerald-500';
    return 'bg-blue-500';
  };

  const getLabel = () => {
    if (percentage < 30) return 'Weak';
    if (percentage < 60) return 'Moderate';
    if (percentage < 85) return 'Strong';
    return 'Titanium';
  };

  const formatCombinations = (num: number) => {
    if (num === 0) return '0';
    if (num < 1e6) return num.toLocaleString();
    return num.toExponential(2).replace('e+', ' × 10^');
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-baseline px-0.5">
        <div className="flex items-baseline gap-3">
          <span className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 leading-none shrink-0">Security Grade</span>
          <span className="text-[11px] font-mono text-slate-500 lowercase opacity-80 whitespace-nowrap">
            {entropyBits} bits • {formatCombinations(combinations)} combinations
          </span>
        </div>
        <span className={`text-lg font-black uppercase tracking-widest ${percentage < 30 ? 'text-red-500' : percentage < 60 ? 'text-yellow-500' : 'text-emerald-500'}`}>
          {getLabel()}
        </span>
      </div>
      <div className="h-2 w-full bg-slate-800/40 rounded-full overflow-hidden">
        <div 
          className={`h-full transition-all duration-700 ease-out ${getColor()}`} 
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

export default StrengthBar;
