
import { PasswordOptions, CharSetConfig } from '../types';

export const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
export const NUMBERS = '0123456789';
export const SIMILAR = 'il1Lo0O';
export const AMBIGUOUS = '{}[]()/\'"`~,;:.<>';

export function getCharsetFromConfig(config: CharSetConfig): string {
  let charset = '';

  if (config.useUppercase) {
    let pool = UPPERCASE;
    if (config.excludeSimilar) pool = pool.split('').filter(c => !SIMILAR.includes(c)).join('');
    charset += pool;
  }
  
  if (config.useLowercase) {
    let pool = LOWERCASE;
    if (config.excludeSimilar) pool = pool.split('').filter(c => !SIMILAR.includes(c)).join('');
    charset += pool;
  }

  if (config.useNumbers) {
    let pool = NUMBERS;
    if (config.excludeSimilar) pool = pool.split('').filter(c => !SIMILAR.includes(c)).join('');
    charset += pool;
  }

  if (config.allowedSymbols.length > 0) {
    let pool = config.allowedSymbols;
    if (config.excludeAmbiguous) pool = pool.split('').filter(c => !AMBIGUOUS.includes(c)).join('');
    charset += pool;
  }

  if (config.customExcluded) {
    const excludedSet = new Set(config.customExcluded.split(''));
    charset = charset.split('').filter(c => !excludedSet.has(c)).join('');
  }

  return Array.from(new Set(charset.split(''))).join('');
}

export function generatePassword(options: PasswordOptions): string {
  const generalCharset = getCharsetFromConfig(options.general);
  const firstCharset = options.firstChar.enabled ? getCharsetFromConfig(options.firstChar) : generalCharset;
  const lastCharset = options.lastChar.enabled ? getCharsetFromConfig(options.lastChar) : generalCharset;

  if (!generalCharset && !firstCharset && !lastCharset) {
    return 'Error: Empty charset pool';
  }

  let password: string[] = new Array(options.length);

  if (options.length === 1) {
    password[0] = getRandomChar(firstCharset || generalCharset || ' ');
  } else {
    password[0] = getRandomChar(firstCharset || generalCharset || ' ');
    password[options.length - 1] = getRandomChar(lastCharset || generalCharset || ' ');
    for (let i = 1; i < options.length - 1; i++) {
      password[i] = getRandomChar(generalCharset || ' ');
    }
  }

  if (options.forceAllSelected && options.length >= 4) {
    const pools: string[] = [];
    if (options.general.useUppercase) pools.push(UPPERCASE.split('').filter(c => !options.general.customExcluded.includes(c) && (!options.general.excludeSimilar || !SIMILAR.includes(c))).join(''));
    if (options.general.useLowercase) pools.push(LOWERCASE.split('').filter(c => !options.general.customExcluded.includes(c) && (!options.general.excludeSimilar || !SIMILAR.includes(c))).join(''));
    if (options.general.useNumbers) pools.push(NUMBERS.split('').filter(c => !options.general.customExcluded.includes(c) && (!options.general.excludeSimilar || !SIMILAR.includes(c))).join(''));
    if (options.general.allowedSymbols.length > 0) pools.push(options.general.allowedSymbols.split('').filter(c => !options.general.customExcluded.includes(c) && (!options.general.excludeAmbiguous || !AMBIGUOUS.includes(c))).join(''));

    const validPools = pools.filter(p => p.length > 0);
    if (validPools.length > 0 && options.length > validPools.length) {
      const indicesToReplace = Array.from({ length: options.length }, (_, i) => i);
      const middleIndices = indicesToReplace.slice(1, -1);
      
      if (middleIndices.length >= validPools.length) {
        for (let i = middleIndices.length - 1; i > 0; i--) {
          const j = Math.floor(cryptoRandom() * (i + 1));
          [middleIndices[i], middleIndices[j]] = [middleIndices[j], middleIndices[i]];
        }
        validPools.forEach((pool, i) => {
          password[middleIndices[i]] = getRandomChar(pool);
        });
      }
    }
  }

  return password.join('');
}

function getRandomChar(pool: string): string {
  if (!pool) return ' ';
  const array = new Uint32Array(1);
  window.crypto.getRandomValues(array);
  return pool[array[0] % pool.length];
}

function cryptoRandom(): number {
  const array = new Uint32Array(1);
  window.crypto.getRandomValues(array);
  return array[0] / (0xffffffff + 1);
}

/**
 * Calculates bits of entropy: log2(charset_size ^ length)
 * This is the industry standard for measuring brute-force resistance.
 */
export function evaluateStrength(password: string): number {
  if (!password || password.length === 0) return 0;
  
  let poolSize = 0;
  if (/[A-Z]/.test(password)) poolSize += 26;
  if (/[a-z]/.test(password)) poolSize += 26;
  if (/[0-9]/.test(password)) poolSize += 10;
  if (/[^A-Za-z0-9]/.test(password)) poolSize += 32; // Average symbol pool size

  if (poolSize === 0) poolSize = 1;

  // Bits of entropy = length * log2(poolSize)
  const entropy = password.length * (Math.log(poolSize) / Math.log(2));
  
  // Normalize to a 0-100 scale where 128 bits is considered "Excellent/Titanium"
  return Math.min(100, (entropy / 128) * 100);
}

export function getEntropyBits(password: string): number {
  if (!password) return 0;
  let poolSize = 0;
  if (/[A-Z]/.test(password)) poolSize += 26;
  if (/[a-z]/.test(password)) poolSize += 26;
  if (/[0-9]/.test(password)) poolSize += 10;
  if (/[^A-Za-z0-9]/.test(password)) poolSize += 32;
  if (poolSize === 0) poolSize = 1;
  return Math.round(password.length * (Math.log(poolSize) / Math.log(2)));
}
