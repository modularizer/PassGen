
export interface CharSetConfig {
  useUppercase: boolean;
  useLowercase: boolean;
  useNumbers: boolean;
  allowedSymbols: string;
  excludeSimilar: boolean;
  excludeAmbiguous: boolean;
  customExcluded: string;
}

export interface PasswordOptions {
  length: number;
  general: CharSetConfig;
  firstChar: CharSetConfig & { enabled: boolean };
  lastChar: CharSetConfig & { enabled: boolean };
  forceAllSelected: boolean;
}
