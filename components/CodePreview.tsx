
import React, { useState, useMemo } from 'react';
import { PasswordOptions } from '../types';
import { getCharsetFromConfig } from '../services/passwordLogic';

interface CodePreviewProps {
  options: PasswordOptions;
}

const CodePreview: React.FC<CodePreviewProps> = ({ options }) => {
  const [lang, setLang] = useState<'js' | 'py'>('js');
  const [isCopied, setIsCopied] = useState(false);

  const charsets = useMemo(() => ({
    main: getCharsetFromConfig(options.general),
    first: options.firstChar.enabled ? getCharsetFromConfig(options.firstChar) : null,
    last: options.lastChar.enabled ? getCharsetFromConfig(options.lastChar) : null,
  }), [options.general, options.firstChar, options.lastChar]);

  const generateJS = () => {
    const lines = [
      `function generate() {`,
      `  const charset = "${charsets.main}";`,
      charsets.first ? `  const firstCharset = "${charsets.first}";` : null,
      charsets.last ? `  const lastCharset = "${charsets.last}";` : null,
      `  const length = ${options.length};`,
      `  let password = "";`,
      '',
      `  for (let i = 0; i < length; i++) {`,
      `    let pool = charset;`,
      charsets.first ? `    if (i === 0) pool = firstCharset;` : null,
      charsets.last ? `    if (i === length - 1) pool = lastCharset;` : null,
      `    const randomInt = window.crypto.getRandomValues(new Uint32Array(1))[0];`,
      `    password += pool[randomInt % pool.length];`,
      `  }`,
      `  return password;`,
      `}`,
      '',
      `console.log(generate());`
    ].filter(l => l !== null);
    return lines.join('\n');
  };

  const generatePy = () => {
    const lines = [
      `import secrets`,
      '',
      `def generate_password():`,
      `    charset = "${charsets.main}"`,
      charsets.first ? `    first_charset = "${charsets.first}"` : null,
      charsets.last ? `    last_charset = "${charsets.last}"` : null,
      `    length = ${options.length}`,
      `    password = []`,
      '',
      `    for i in range(length):`,
      `        pool = charset`,
      charsets.first ? `        if i == 0: pool = first_charset` : null,
      charsets.last ? `        if i == length - 1: pool = last_charset` : null,
      `        password.append(secrets.choice(pool))`,
      `    return "".join(password)`,
      '',
      `print(generate_password())`
    ].filter(l => l !== null);
    return lines.join('\n');
  };

  const highlight = (code: string, language: 'js' | 'py') => {
    let escaped = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const jsTokens = [
      { type: 'keyword', regex: /\b(function|let|const|return|for|if|else|while|new|async|await|import|export|default|type|interface|from)\b/g },
      { type: 'builtin', regex: /\b(console|window|crypto|getRandomValues|Uint32Array|Math|Array|Set|Promise|Object|JSON)\b/g },
      { type: 'method', regex: /\b(log|push|pop|split|join|map|filter|reduce|test|match|replace|length)\b/g },
      { type: 'string', regex: /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)/g },
      { type: 'number', regex: /\b(\d+)\b/g },
    ];

    const pyTokens = [
      { type: 'keyword', regex: /\b(import|from|def|class|for|in|if|elif|else|while|return|lambda|None|True|False|as)\b/g },
      { type: 'builtin', regex: /\b(print|range|len|str|int|list|dict|set|secrets|choice)\b/g },
      { type: 'method', regex: /\b(append|join|split|replace|startswith|endswith|values|keys|items|get)\b/g },
      { type: 'string', regex: /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g },
      { type: 'number', regex: /\b(\d+)\b/g },
    ];

    const tokens = language === 'js' ? jsTokens : pyTokens;
    const colors: Record<string, string> = {
      keyword: 'text-pink-400',
      builtin: 'text-cyan-400',
      method: 'text-blue-400',
      string: 'text-yellow-200',
      number: 'text-orange-400',
    };

    let parts: { start: number; end: number; type: string; text: string }[] = [];
    tokens.forEach(token => {
      let match;
      token.regex.lastIndex = 0;
      while ((match = token.regex.exec(escaped)) !== null) {
        parts.push({ start: match.index, end: match.index + match[0].length, type: token.type, text: match[0] });
      }
    });

    parts.sort((a, b) => a.start - b.start);

    let result = '';
    let lastPos = 0;
    for (const part of parts) {
      if (part.start < lastPos) continue;
      result += escaped.substring(lastPos, part.start);
      result += `<span class="${colors[part.type]}">${part.text}</span>`;
      lastPos = part.end;
    }
    result += escaped.substring(lastPos);

    return <div dangerouslySetInnerHTML={{ __html: result }} />;
  };

  const currentCode = lang === 'js' ? generateJS() : generatePy();

  const handleCopy = () => {
    navigator.clipboard.writeText(currentCode);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="bg-slate-900/40 border border-white/5 rounded-2xl overflow-hidden shadow-2xl">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-slate-950/50">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500/40"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/40"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/40"></div>
          </div>
          <div className="flex bg-slate-950/80 p-1 rounded-lg border border-white/5 ml-2">
            <button onClick={() => setLang('js')} className={`px-3 py-0.5 rounded-md text-[9px] font-bold transition-all ${lang === 'js' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>JS</button>
            <button onClick={() => setLang('py')} className={`px-3 py-0.5 rounded-md text-[9px] font-bold transition-all ${lang === 'py' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>PY</button>
          </div>
        </div>
        <button onClick={handleCopy} className="flex items-center gap-2 text-[9px] font-bold text-slate-600 hover:text-blue-400 transition-colors">
          <i className={`fa-solid ${isCopied ? 'fa-check text-emerald-500' : 'fa-copy'}`}></i>
          {isCopied ? 'Done' : 'Copy'}
        </button>
      </div>
      <div className="group relative">
        {/* Height calculation: 11px font * 1.625 line-height = 17.875px per line. 15 lines = 268.125px. Adding 40px for p-5 top/bottom padding = 308px. */}
        <div className="p-5 bg-slate-950/60 overflow-auto selection:bg-blue-500/30 h-[308px] scroll-container">
          <style>{`
            .scroll-container::-webkit-scrollbar { height: 5px; width: 5px; }
            .scroll-container::-webkit-scrollbar-track { background: transparent; }
            .scroll-container::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.03); border-radius: 10px; }
            .scroll-container:hover::-webkit-scrollbar-thumb { background: rgba(59, 130, 246, 0.2); }
          `}</style>
          <pre className="text-[11px] font-mono leading-relaxed text-slate-400">
            <code>{highlight(currentCode, lang)}</code>
          </pre>
        </div>
        <div className="absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-slate-950/40 to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity"></div>
      </div>
    </div>
  );
};

export default CodePreview;
