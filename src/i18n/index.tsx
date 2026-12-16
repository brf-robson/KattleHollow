import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en, type Dictionary } from './en';
import { ptBR } from './pt-BR';

export type Language = 'en' | 'pt-BR';

export const DICTIONARIES: Record<Language, Dictionary> = {
  en,
  'pt-BR': ptBR,
};

export const LANGUAGES = Object.keys(DICTIONARIES) as Language[];

const STORAGE_KEY = 'kattlehollow-language';

/** Saved choice first, then the browser's language, then English. */
export function detectLanguage(saved: string | null, browserLanguages: readonly string[]): Language {
  if (saved && (LANGUAGES as string[]).includes(saved)) return saved as Language;
  for (const tag of browserLanguages) {
    if (tag.toLowerCase().startsWith('pt')) return 'pt-BR';
    if (tag.toLowerCase().startsWith('en')) return 'en';
  }
  return 'en';
}

function initialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    // storage unavailable
  }
  return detectLanguage(saved, navigator.languages ?? [navigator.language]);
}

interface I18nValue {
  lang: Language;
  t: Dictionary;
  setLang: (lang: Language) => void;
}

const I18nContext = createContext<I18nValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(initialLanguage);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage unavailable: choice lasts for this visit only
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(() => ({ lang, t: DICTIONARIES[lang], setLang }), [lang, setLang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <LanguageProvider>');
  return ctx;
}
