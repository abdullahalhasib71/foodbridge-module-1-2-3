import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const LangContext = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => {
    const saved = localStorage.getItem('fb_lang') ?? 'bn';
    document.documentElement.lang = saved;
    return saved;
  });

  const value = useMemo(() => {
    const locale = lang === 'bn' ? 'bn-BD' : 'en-GB';
    return {
      lang,
      toggle: () => {
        const next = lang === 'bn' ? 'en' : 'bn';
        localStorage.setItem('fb_lang', next);
        document.documentElement.lang = next;
        setLang(next);
      },
      // L('English', 'বাংলা'): every string carries both languages inline.
      L: (en, bn) => (lang === 'bn' && bn ? bn : en),
      num: (n) => new Intl.NumberFormat(locale).format(n ?? 0),
      date: (d, opts = { day: 'numeric', month: 'short' }) => new Intl.DateTimeFormat(locale, opts).format(new Date(d)),
      time: (d) => new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(new Date(d)),
      dateTime: (d) =>
        new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(d)),
    };
  }, [lang]);

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

/** "2 h 15 min" style durations in the active language. */
export function useDuration() {
  const { L, num } = useLang();
  return useCallback(
    (ms) => {
      const mins = Math.max(0, Math.round(ms / 60_000));
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      if (h >= 24) {
        const d = Math.floor(h / 24);
        return L(`${d} day${d > 1 ? 's' : ''}`, `${num(d)} দিন`);
      }
      if (h === 0) return L(`${m} min`, `${num(m)} মিনিট`);
      return m ? L(`${h} h ${m} min`, `${num(h)} ঘণ্টা ${num(m)} মিনিট`) : L(`${h} h`, `${num(h)} ঘণ্টা`);
    },
    [L, num],
  );
}
