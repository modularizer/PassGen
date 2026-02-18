
import { PasswordOptions, CharSetConfig } from '../types';

const DEFAULT_CHARSET: CharSetConfig = {
  useUppercase: true,
  useLowercase: true,
  useNumbers: true,
  allowedSymbols: '!@#$%^&*',
  excludeSimilar: false,
  excludeAmbiguous: false,
  customExcluded: '',
};

const KEY_MAP: Record<string, string> = {
  length: 'len',
  forceAllSelected: 'var',
};

const CONFIG_MAP: Record<string, keyof CharSetConfig> = {
  u: 'useUppercase',
  lc: 'useLowercase',
  n: 'useNumbers',
  s: 'allowedSymbols',
  es: 'excludeSimilar',
  ea: 'excludeAmbiguous',
  x: 'customExcluded',
};

const PREFIXES = {
  general: 'g',
  firstChar: 'f',
  lastChar: 'e', // 'e' for End
};

export function optionsToParams(options: PasswordOptions): URLSearchParams {
  const params = new URLSearchParams();

  // Root options
  params.set(KEY_MAP.length, options.length.toString());
  if (!options.forceAllSelected) params.set(KEY_MAP.forceAllSelected, '0');

  const serializeConfig = (prefix: string, config: CharSetConfig, enabled?: boolean) => {
    if (enabled === false) return;
    if (enabled === true) params.set(`${prefix}on`, '1');

    Object.entries(CONFIG_MAP).forEach(([shortKey, longKey]) => {
      const val = config[longKey];
      const pKey = `${prefix}${shortKey}`;
      
      if (typeof val === 'boolean') {
        if (val !== DEFAULT_CHARSET[longKey]) {
          params.set(pKey, val ? '1' : '0');
        }
      } else if (typeof val === 'string') {
        if (val !== DEFAULT_CHARSET[longKey]) {
          params.set(pKey, val);
        }
      }
    });
  };

  serializeConfig(PREFIXES.general, options.general);
  serializeConfig(PREFIXES.firstChar, options.firstChar, options.firstChar.enabled);
  serializeConfig(PREFIXES.lastChar, options.lastChar, options.lastChar.enabled);

  return params;
}

export function paramsToOptions(params: URLSearchParams): Partial<PasswordOptions> {
  const options: any = {
    general: { ...DEFAULT_CHARSET },
    firstChar: { ...DEFAULT_CHARSET, enabled: false },
    lastChar: { ...DEFAULT_CHARSET, enabled: false },
  };

  const parseBool = (v: string | null) => v === '1';

  // Root
  const len = params.get(KEY_MAP.length);
  if (len) options.length = parseInt(len, 10);
  
  const variety = params.get(KEY_MAP.forceAllSelected);
  if (variety === '0') options.forceAllSelected = false;

  const deserializeConfig = (prefix: string, section: 'general' | 'firstChar' | 'lastChar') => {
    if (section !== 'general') {
      options[section].enabled = params.get(`${prefix}on`) === '1';
    }

    Object.entries(CONFIG_MAP).forEach(([shortKey, longKey]) => {
      const pKey = `${prefix}${shortKey}`;
      const val = params.get(pKey);
      if (val !== null) {
        if (typeof DEFAULT_CHARSET[longKey] === 'boolean') {
          options[section][longKey] = parseBool(val);
        } else {
          options[section][longKey] = val;
        }
      }
    });
  };

  deserializeConfig(PREFIXES.general, 'general');
  deserializeConfig(PREFIXES.firstChar, 'firstChar');
  deserializeConfig(PREFIXES.lastChar, 'lastChar');

  return options;
}
