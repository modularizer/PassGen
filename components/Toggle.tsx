
import React from 'react';

interface ToggleProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const Toggle: React.FC<ToggleProps> = ({ label, description, checked, onChange }) => {
  return (
    <label className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/20 border border-white/5 hover:border-white/10 transition-all cursor-pointer group select-none">
      <div className="flex flex-col">
        <span className="text-sm font-bold text-slate-200 group-hover:text-white transition-colors leading-tight">{label}</span>
        {description && <span className="text-[11px] text-slate-500 mt-0.5 font-medium leading-tight">{description}</span>}
      </div>
      <div 
        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${checked ? 'bg-blue-600 shadow-[0_0_10px_rgba(37,99,235,0.4)]' : 'bg-slate-800'}`}
        onClick={(e) => {
          e.preventDefault();
          onChange(!checked);
        }}
      >
        <span
          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out mt-0.5 ml-0.5 ${checked ? 'translate-x-4' : 'translate-x-0'}`}
        />
      </div>
    </label>
  );
};

export default Toggle;
