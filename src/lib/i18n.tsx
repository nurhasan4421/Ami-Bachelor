import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type AppLang = 'en' | 'bn';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

interface LanguageContextValue {
  lang: AppLang;
  setLang: (next: AppLang) => void;
  tr: (en: string, bn: string) => string;
  n: (val: string | number | null | undefined) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => {},
  tr: (en) => en,
  n: (val) => String(val ?? ''),
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLang>(() => {
    try {
      const saved = localStorage.getItem('ami_lang');
      return saved === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('ami_lang', lang);
    } catch {}
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
    }
  }, [lang]);

  const setLang = useCallback((next: AppLang) => {
    setLangState(next);
  }, []);

  const tr = useCallback((en: string, bn: string) => (lang === 'bn' ? bn : en), [lang]);
  const n = useCallback(
    (val: string | number | null | undefined) => {
      if (val === null || val === undefined) return '';
      return lang === 'bn' ? toBnDigits(val) : String(val);
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, tr, n }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageDualSwitch({ className = '' }: { className?: string }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language"
      className={`inline-flex items-center p-0.5 rounded-full bg-[#e5e6e1] border border-[#d6d6d6] shadow-2xs select-none ${className}`}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`px-2.5 py-0.5 rounded-full text-[10px] font-sf-bold leading-tight transition-all cursor-pointer ${
          lang === 'en'
            ? 'bg-white text-[#141414] shadow-xs'
            : 'text-[#626262] hover:text-[#141414]'
        }`}
      >
        English
      </button>
      <button
        type="button"
        onClick={() => setLang('bn')}
        className={`px-2.5 py-0.5 rounded-full text-[10px] font-sf-bold leading-tight transition-all cursor-pointer ${
          lang === 'bn'
            ? 'bg-white text-[#141414] shadow-xs'
            : 'text-[#626262] hover:text-[#141414]'
        }`}
      >
        বাংলা
      </button>
    </div>
  );
}
