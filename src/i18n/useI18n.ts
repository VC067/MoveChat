import { useSyncExternalStore } from 'react';
import {
  getIntlLocale,
  getLanguagePreference,
  getResolvedLocale,
  setLanguagePreference,
  subscribeLocale,
  t,
  tp,
  type LanguagePreference,
} from './index';

const getSnapshot = () => `${getLanguagePreference()}:${getResolvedLocale()}`;

export function useI18n() {
  useSyncExternalStore(subscribeLocale, getSnapshot, getSnapshot);
  const language = getLanguagePreference();
  const locale = getResolvedLocale();
  const intlLocale = getIntlLocale(locale);

  return {
    language,
    locale,
    intlLocale,
    setLanguage: (pref: LanguagePreference) => setLanguagePreference(pref),
    t,
    tp,
  };
}
