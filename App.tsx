
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { PasswordOptions, CharSetConfig } from './types';
import { generatePassword, evaluateStrength, getCharsetFromConfig, getEntropyBits, UPPERCASE, LOWERCASE, NUMBERS } from './services/passwordLogic';
import { optionsToParams, paramsToOptions } from './services/urlSync';
import StrengthBar from './components/StrengthBar';
import SettingsGroup from './components/SettingsGroup';
import Toggle from './components/Toggle';
import CodePreview from './components/CodePreview';

const ALL_SYMBOLS = '!@#$%^&*()_+-=[]{}|;:,.<>?/\\';
const BASIC_SYMBOLS = '!@#$%^&*';
const BRACE_SYMBOLS = '[]{}()';
const LENGTH_PRESETS = [6, 8, 10, 12, 16, 20, 24, 32, 36, 48, 64];

const DEFAULT_CHARSET: CharSetConfig = {
  useUppercase: true,
  useLowercase: true,
  useNumbers: true,
  allowedSymbols: BASIC_SYMBOLS,
  excludeSimilar: false,
  excludeAmbiguous: false,
  customExcluded: '',
};

const App: React.FC = () => {
  // Initialize state from URL if present, otherwise use defaults
  const [options, setOptions] = useState<PasswordOptions>(() => {
    const params = new URLSearchParams(window.location.search);
    const initial = paramsToOptions(params);
    return {
      length: initial.length ?? 24,
      general: initial.general ?? { ...DEFAULT_CHARSET },
      firstChar: initial.firstChar ?? { ...DEFAULT_CHARSET, enabled: false },
      lastChar: initial.lastChar ?? { ...DEFAULT_CHARSET, enabled: false },
      forceAllSelected: initial.forceAllSelected ?? true
    } as PasswordOptions;
  });

  const [password, setPassword] = useState('');
  const [strength, setStrength] = useState(0);
  const [entropyBits, setEntropyBits] = useState(0);
  const [isCopied, setIsCopied] = useState(false);
  const [openSection, setOpenSection] = useState<'general' | 'first' | 'last'>('general');
  
  const isManualEdit = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isFirstLoad = useRef(true);

  const handleGenerate = useCallback(() => {
    const newPass = generatePassword(options);
    setPassword(newPass);
    setStrength(evaluateStrength(newPass));
    setEntropyBits(getEntropyBits(newPass));
    setIsCopied(false);
  }, [options]);

  // Handle generation on option changes
  useEffect(() => {
    if (!isManualEdit.current) {
      handleGenerate();
    }
    isManualEdit.current = false;
  }, [handleGenerate]);

  // Sync state to URL
  useEffect(() => {
    // Skip on very first mount to avoid overriding URL if user is coming with a link
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      return;
    }
    
    const params = optionsToParams(options);
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState({}, '', newUrl);
  }, [options]);

  // Listen for browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const newOptions = paramsToOptions(params);
      setOptions(prev => ({
        ...prev,
        ...newOptions,
        general: newOptions.general ?? prev.general,
        firstChar: newOptions.firstChar ?? prev.firstChar,
        lastChar: newOptions.lastChar ?? prev.lastChar,
      }));
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const combinations = useMemo(() => {
    const cGen = getCharsetFromConfig(options.general).length;
    const cFirst = options.firstChar.enabled ? getCharsetFromConfig(options.firstChar).length : cGen;
    const cLast = options.lastChar.enabled ? getCharsetFromConfig(options.lastChar).length : cGen;
    const L = options.length;

    if (L <= 0 || (cGen === 0 && cFirst === 0 && cLast === 0)) return 0;
    if (L === 1) return cFirst;
    if (L === 2) return cFirst * cLast;
    return cFirst * Math.pow(cGen, L - 2) * cLast;
  }, [options]);

  const pools = useMemo(() => ({
    general: getCharsetFromConfig(options.general),
    first: options.firstChar.enabled ? getCharsetFromConfig(options.firstChar) : getCharsetFromConfig(options.general),
    last: options.lastChar.enabled ? getCharsetFromConfig(options.lastChar) : getCharsetFromConfig(options.general)
  }), [options.general, options.firstChar, options.lastChar]);

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    isManualEdit.current = true;
    setPassword(val);
    setStrength(evaluateStrength(val));
    setEntropyBits(getEntropyBits(val));
    setIsCopied(false);
    setOptions(prev => ({ ...prev, length: val.length }));
  };

  const copyToClipboard = async () => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy!', err);
    }
  };

  const updateConfig = (section: 'general' | 'firstChar' | 'lastChar', updates: Partial<CharSetConfig & { enabled?: boolean }>) => {
    setOptions(prev => ({
      ...prev,
      [section]: { ...(prev[section] as any), ...updates }
    }));
  };

  const handleMasterPoolChange = (section: 'general' | 'firstChar' | 'lastChar', newPool: string) => {
    const config = options[section] as CharSetConfig;
    const currentPool = getCharsetFromConfig(config);
    const removedChars = currentPool.split('').filter(c => !newPool.includes(c));
    const addedChars = newPool.split('').filter(c => !currentPool.includes(c));

    let nextExclusions = config.customExcluded;
    let nextSymbols = config.allowedSymbols;

    removedChars.forEach(c => { 
      if (!nextExclusions.includes(c)) nextExclusions += c; 
    });
    
    addedChars.forEach(c => {
      if (nextExclusions.includes(c)) {
        nextExclusions = nextExclusions.replace(c, '');
      } else if (!UPPERCASE.includes(c) && !LOWERCASE.includes(c) && !NUMBERS.includes(c)) {
        if (!nextSymbols.includes(c)) nextSymbols += c;
      }
    });

    updateConfig(section, { customExcluded: nextExclusions, allowedSymbols: nextSymbols });
  };

  const renderCharSetConfig = (section: 'general' | 'firstChar' | 'lastChar', title: string) => {
    const config = options[section] as (CharSetConfig & { enabled?: boolean });
    const isFirstOrLast = section !== 'general';
    const sectionId = section === 'general' ? 'general' : section === 'firstChar' ? 'first' : 'last';
    const isOpen = openSection === sectionId;
    const isDisabledByParent = isFirstOrLast && !config.enabled;
    const currentPool = getCharsetFromConfig(config);

    return (
      <div className={`bg-slate-900/30 border border-white/5 rounded-xl transition-all duration-300 overflow-hidden ${isOpen ? 'mb-4 shadow-[0_0_30px_rgba(30,41,59,0.5)]' : 'mb-2 opacity-70 hover:opacity-100'}`}>
        <div className="flex items-center justify-between p-4 transition-colors">
          <button 
            onClick={() => setOpenSection(sectionId)} 
            className="flex-1 flex items-center gap-4 text-left focus:outline-none group/btn"
          >
            <i className={`fa-solid fa-chevron-down text-[10px] transition-transform duration-300 ${isOpen ? 'rotate-180 text-blue-400' : 'text-slate-600'}`}></i>
            <h3 className={`text-[11px] font-black uppercase tracking-widest transition-colors ${isOpen ? 'text-blue-400' : 'text-slate-400 group-hover/btn:text-slate-300'}`}>
              {title}
            </h3>
          </button>
          
          {isFirstOrLast && (
            <div className="flex items-center gap-3 border-l border-white/5 pl-4 ml-4">
               <span className={`text-[9px] font-black uppercase tracking-widest transition-colors ${config.enabled ? 'text-blue-400' : 'text-slate-600'}`}>
                 {config.enabled ? 'Custom' : 'Inherit'}
               </span>
               <div 
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-all duration-200 ease-in-out ${config.enabled ? 'bg-blue-600 shadow-[0_0_10px_rgba(37,99,235,0.3)]' : 'bg-slate-800'}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    updateConfig(section, { enabled: !config.enabled });
                  }}
                >
                  <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out mt-0.5 ml-0.5 ${config.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
            </div>
          )}
        </div>

        {isOpen && (
          <div className="p-4 pt-0 space-y-5 animate-in slide-in-from-top-2 duration-300">
            <div className={`${isDisabledByParent ? 'opacity-30 pointer-events-none grayscale' : 'opacity-100'} space-y-5 transition-all duration-300`}>
              <SettingsGroup title="Core Sets">
                <div className="grid grid-cols-3 gap-1.5">
                  <Toggle label="A-Z" checked={config.useUppercase} onChange={(v) => updateConfig(section, { useUppercase: v })} />
                  <Toggle label="a-z" checked={config.useLowercase} onChange={(v) => updateConfig(section, { useLowercase: v })} />
                  <Toggle label="0-9" checked={config.useNumbers} onChange={(v) => updateConfig(section, { useNumbers: v })} />
                </div>
              </SettingsGroup>

              <SettingsGroup title="Quick Filters">
                <div className="grid grid-cols-2 gap-1.5">
                  <Toggle label="No Similar" description="Hide il1Lo0O" checked={config.excludeSimilar} onChange={(v) => updateConfig(section, { excludeSimilar: v })} />
                  <Toggle label="No Ambiguous" description="Hide {}[]()/ etc" checked={config.excludeAmbiguous} onChange={(v) => updateConfig(section, { excludeAmbiguous: v })} />
                </div>
              </SettingsGroup>

              <SettingsGroup title="Symbols Selection" headerAction={
                <div className="flex gap-1">
                  {['none', 'basic', 'braces', 'all'].map(p => (
                    <button 
                      key={p} 
                      onClick={() => updateConfig(section, { allowedSymbols: p === 'all' ? ALL_SYMBOLS : p === 'braces' ? BRACE_SYMBOLS : p === 'basic' ? BASIC_SYMBOLS : '' })} 
                      className="px-2 py-0.5 text-[9px] font-black uppercase tracking-tight bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded transition-all border border-white/5 active:scale-95"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              }>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(32px,1fr))] gap-0.5">
                  {ALL_SYMBOLS.split('').map(char => (
                    <button 
                      key={char} 
                      onClick={() => updateConfig(section, { allowedSymbols: config.allowedSymbols.includes(char) ? config.allowedSymbols.replace(char, '') : config.allowedSymbols + char })} 
                      className={`h-9 flex items-center justify-center text-xl font-mono transition-all rounded-md border ${config.allowedSymbols.includes(char) ? 'bg-blue-600/40 border-blue-500/50 text-blue-100 shadow-inner' : 'bg-slate-950/40 border-white/5 text-slate-500 hover:bg-slate-900 hover:text-slate-300'}`}
                    >
                      {char}
                    </button>
                  ))}
                </div>
              </SettingsGroup>

              <SettingsGroup title="Manual Exclusions">
                <input 
                  type="text" 
                  placeholder="Characters to skip..." 
                  value={config.customExcluded} 
                  onChange={(e) => updateConfig(section, { customExcluded: e.target.value })} 
                  className="w-full bg-slate-950 border border-white/5 rounded-lg px-3 py-2 text-sm font-mono text-slate-400 focus:outline-none focus:border-blue-500/30 transition-colors" 
                />
              </SettingsGroup>

              <SettingsGroup title="Character Pool">
                <div className="relative group">
                  <div className="absolute -inset-px bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-xl blur-sm opacity-0 group-focus-within:opacity-100 transition-opacity"></div>
                  <textarea 
                    value={currentPool} 
                    onChange={(e) => handleMasterPoolChange(section, e.target.value)} 
                    className="relative w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-2 pb-8 text-sm font-mono text-blue-400 focus:outline-none focus:border-blue-500/50 transition-all selection:bg-blue-500/30 min-h-[72px] break-all resize-none" 
                    spellCheck={false} 
                  />
                  <div className="absolute right-3 bottom-2 flex items-center gap-2 pointer-events-none z-10">
                    <span className="text-[10px] font-black text-slate-600 uppercase bg-slate-900 px-2.5 py-0.5 rounded border border-white/5 tracking-widest">{currentPool.length} chars</span>
                  </div>
                </div>
              </SettingsGroup>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 md:py-12 animate-in fade-in duration-500">
      <main className="space-y-6">
        <div className="bg-slate-900/40 border border-white/5 p-6 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] space-y-6">
          <div className="relative group">
            <div className={`absolute -inset-1 rounded-2xl blur-lg opacity-20 transition-all duration-1000 ${strength > 80 ? 'bg-blue-500' : strength > 50 ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
            <div className="relative flex items-center bg-slate-950/80 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden shadow-2xl focus-within:border-blue-500/50 transition-all min-h-[88px]">
              <div className="relative flex-1 min-w-0 h-full flex items-center overflow-hidden">
                <div 
                  ref={scrollRef} 
                  className="absolute inset-0 whitespace-nowrap overflow-x-hidden pointer-events-none flex items-center select-none" 
                  style={{ fontFamily: 'ui-monospace, monospace', fontSize: 'clamp(1.25rem, 3vw, 1.875rem)', padding: '1.25rem' }}
                >
                  {password.split('').map((char, i) => {
                    const pool = i === 0 ? pools.first : i === password.length - 1 ? pools.last : pools.general;
                    return (
                      <span key={i} className={pool.includes(char) ? 'text-blue-400' : 'text-red-500 bg-red-500/10 font-black'}>
                        {char}
                      </span>
                    );
                  })}
                </div>
                <input 
                  type="text" 
                  value={password} 
                  onChange={handlePasswordChange} 
                  onScroll={(e) => {
                    if (scrollRef.current) {
                      scrollRef.current.scrollLeft = e.currentTarget.scrollLeft;
                    }
                  }} 
                  spellCheck={false} 
                  className="w-full bg-transparent text-transparent caret-blue-400 focus:outline-none selection:bg-blue-500/30 relative z-10 overflow-x-auto whitespace-nowrap px-5 py-5 text-[clamp(1.25rem,3vw,1.875rem)] font-mono" 
                />
              </div>
              <div className="flex items-center gap-2.5 p-2.5 pr-4 h-full shrink-0 bg-slate-950/40 border-l border-white/5 z-20">
                <button 
                  onClick={handleGenerate} 
                  className="flex items-center justify-center w-14 h-14 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-white/5 transition-all active:scale-90"
                >
                  <i className="fa-solid fa-rotate-right text-xl"></i>
                </button>
                <button 
                  onClick={copyToClipboard} 
                  className={`relative flex items-center gap-4 px-6 h-14 rounded-xl font-black text-xs uppercase tracking-widest transition-all ${isCopied ? 'bg-emerald-600 text-white' : 'bg-blue-600 text-white hover:bg-blue-500 active:scale-95'}`}
                >
                  <i className={`fa-solid ${isCopied ? 'fa-check' : 'fa-copy'}`}></i>
                  <span>{isCopied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          </div>
          <StrengthBar percentage={strength} combinations={combinations} entropyBits={entropyBits} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <div className="space-y-4">
            {renderCharSetConfig('general', 'Global Character Pool')}
            {renderCharSetConfig('firstChar', 'Start Character Rules')}
            {renderCharSetConfig('lastChar', 'End Character Rules')}
          </div>
          <div className="space-y-6 md:sticky md:top-8">
            <div className="bg-slate-900/30 border border-white/5 p-6 rounded-xl space-y-8">
              <div className="space-y-5">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Architectural Length</label>
                  <input 
                    type="number" 
                    min="1" 
                    max="128" 
                    value={options.length} 
                    onChange={(e) => setOptions({ ...options, length: Math.min(Math.max(parseInt(e.target.value) || 1, 1), 128) })} 
                    className="w-16 bg-slate-950 border border-blue-500/20 rounded-lg py-1 text-center text-xl font-mono font-bold text-blue-400 focus:outline-none focus:border-blue-500/50" 
                  />
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="128" 
                  value={options.length} 
                  onChange={(e) => setOptions({ ...options, length: parseInt(e.target.value) })} 
                  className="w-full h-1.5 bg-slate-800 rounded-full appearance-none cursor-pointer accent-blue-600" 
                />
                <div className="flex flex-wrap gap-2">
                  {LENGTH_PRESETS.map(preset => (
                    <button 
                      key={preset} 
                      onClick={() => setOptions({ ...options, length: preset })} 
                      className={`px-3 py-1.5 text-[10px] font-bold rounded-lg border transition-all ${options.length === preset ? 'bg-blue-600 text-white border-blue-400' : 'bg-slate-800 border-white/5 text-slate-400 hover:text-white'}`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
              <SettingsGroup title="Global Constraints">
                <Toggle 
                  label="Enforce Variety" 
                  description="Force inclusion of every selected character set" 
                  checked={options.forceAllSelected} 
                  onChange={(v) => setOptions(p => ({ ...p, forceAllSelected: v }))} 
                />
              </SettingsGroup>
            </div>
            <CodePreview options={options} />
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
