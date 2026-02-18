
import React from 'react';

interface SettingsGroupProps {
  title: string;
  children: React.ReactNode;
  headerAction?: React.ReactNode;
}

const SettingsGroup: React.FC<SettingsGroupProps> = ({ title, children, headerAction }) => {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] border-l-2 border-slate-800 pl-3 leading-none">{title}</h3>
        {headerAction && <div className="flex items-center gap-1.5">{headerAction}</div>}
      </div>
      <div className="grid grid-cols-1 gap-1.5">
        {children}
      </div>
    </div>
  );
};

export default SettingsGroup;
