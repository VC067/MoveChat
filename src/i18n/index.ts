import { LOCALE_CATALOGS, LOCALE_DEFINITIONS } from './locales';
import {
  SUPPORTED_LOCALE_CODES,
  type LanguagePreference,
  type LocaleDefinition,
  type SupportedLocale,
  type TranslationParams,
} from './types';

export { LOCALE_DEFINITIONS } from './locales';
export { SUPPORTED_LOCALE_CODES } from './types';
export type {
  LanguagePreference,
  LocaleDefinition,
  MessageCatalog,
  SupportedLocale,
  TranslationParams,
} from './types';

const SUPPORTED_SET = new Set<string>(SUPPORTED_LOCALE_CODES);
const LOCALE_META = new Map<SupportedLocale, LocaleDefinition>(
  LOCALE_DEFINITIONS.map(entry => [entry.code, entry])
);
const PLURAL_RULES_CACHE = new Map<string, Intl.PluralRules>();

let currentPreference: LanguagePreference = 'auto';
const listeners = new Set<() => void>();

export const isSupportedLocale = (value: unknown): value is SupportedLocale =>
  typeof value === 'string' && SUPPORTED_SET.has(value);

export const isValidLanguagePreference = (value: unknown): value is LanguagePreference =>
  value === 'auto' || isSupportedLocale(value);

/**
 * Map a browser/BCP-47 locale tag (e.g. "ru-RU", "zh-Hans", "pt-BR") to a
 * supported extension locale, or null when unsupported.
 */
export function normalizeLocaleTag(tag?: string | null): SupportedLocale | null {
  if (!tag || typeof tag !== 'string') return null;
  const normalized = tag.trim().replace(/_/g, '-').toLowerCase();
  if (!normalized) return null;

  if (normalized === 'zh-cn' || normalized === 'zh-sg' || normalized === 'zh' || normalized.startsWith('zh-hans')) {
    return 'zh_CN';
  }
  // Traditional Chinese (zh-TW, zh-HK, zh-MO, zh-Hant) falls back to English
  // rather than serving Simplified Chinese unexpectedly.
  if (normalized.startsWith('zh-')) {
    return null;
  }

  if (normalized === 'pt-br' || normalized === 'pt') {
    return 'pt_BR';
  }
  if (normalized.startsWith('pt-')) {
    return normalized === 'pt-br' ? 'pt_BR' : null;
  }

  const base = normalized.split('-')[0];
  if (isSupportedLocale(base)) return base;
  return null;
}

export function detectBrowserLocale(): SupportedLocale {
  const candidates: Array<string | undefined> = [];

  try {
    const uiLang = globalThis.chrome?.i18n?.getUILanguage?.();
    if (uiLang) candidates.push(uiLang);
  } catch {
    // Ignore when extension i18n API is unavailable (e.g. unit tests / preview).
  }

  if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages)) {
      candidates.push(...navigator.languages);
    }
    if (navigator.language) {
      candidates.push(navigator.language);
    }
  }

  for (const candidate of candidates) {
    const matched = normalizeLocaleTag(candidate);
    if (matched) return matched;
  }
  return 'en';
}

export function resolveLocale(preference: LanguagePreference = currentPreference): SupportedLocale {
  if (preference === 'auto') return detectBrowserLocale();
  return isSupportedLocale(preference) ? preference : 'en';
}

export function getLanguagePreference(): LanguagePreference {
  return currentPreference;
}

export function getResolvedLocale(): SupportedLocale {
  return resolveLocale(currentPreference);
}

export function getIntlLocale(locale: SupportedLocale = getResolvedLocale()): string {
  return LOCALE_META.get(locale)?.intlLocale ?? 'en';
}

function syncDocumentLang(locale: SupportedLocale): void {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = getIntlLocale(locale);
  }
}

export function setLanguagePreference(preference: LanguagePreference): void {
  const next: LanguagePreference = isValidLanguagePreference(preference) ? preference : 'auto';
  const prevResolved = resolveLocale(currentPreference);
  const nextResolved = resolveLocale(next);
  const changed = next !== currentPreference || prevResolved !== nextResolved;
  currentPreference = next;
  syncDocumentLang(nextResolved);
  if (changed) {
    listeners.forEach(listener => listener());
  }
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (token, name: string) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : token
  );
}

export function t(
  key: string,
  params?: TranslationParams,
  localeOverride?: SupportedLocale
): string {
  const locale = localeOverride ?? getResolvedLocale();
  const message =
    LOCALE_CATALOGS[locale]?.[key]?.message ??
    LOCALE_CATALOGS.en[key]?.message ??
    key;
  return interpolate(message, params);
}

function getPluralCategory(count: number, intlLocale: string): Intl.LDMLPluralRule {
  let pr = PLURAL_RULES_CACHE.get(intlLocale);
  if (!pr) {
    pr = new Intl.PluralRules(intlLocale);
    PLURAL_RULES_CACHE.set(intlLocale, pr);
  }
  return pr.select(count);
}

export function tp(
  baseKey: string,
  count: number,
  params?: TranslationParams,
  localeOverride?: SupportedLocale
): string {
  const locale = localeOverride ?? getResolvedLocale();
  const catalog = LOCALE_CATALOGS[locale];
  const intl = getIntlLocale(locale);

  let template: string | undefined;
  if (count === 0 && catalog?.[`${baseKey}_zero`]?.message) {
    template = catalog[`${baseKey}_zero`].message;
  } else {
    const category = getPluralCategory(count, intl);
    template =
      catalog?.[`${baseKey}_${category}`]?.message ??
      catalog?.[`${baseKey}_other`]?.message;
  }

  if (template === undefined) {
    const enCategory = getPluralCategory(count, 'en');
    template =
      LOCALE_CATALOGS.en[`${baseKey}_${enCategory}`]?.message ??
      LOCALE_CATALOGS.en[`${baseKey}_other`]?.message ??
      baseKey;
  }

  return interpolate(template, { count, ...params });
}

type StorageChangeListener = Parameters<typeof chrome.storage.onChanged.addListener>[0];
let activeStorageListener: StorageChangeListener | null = null;

function readLanguageFromSettingsRecord(record: unknown): LanguagePreference {
  if (!record || typeof record !== 'object') return 'auto';
  const lang = (record as { language?: unknown }).language;
  return isValidLanguagePreference(lang) ? lang : 'auto';
}

export function attachI18nStorageListener(): void {
  const onChanged = globalThis.chrome?.storage?.onChanged;
  if (!onChanged?.addListener || activeStorageListener) return;
  activeStorageListener = (changes, area) => {
    if (area === 'local' && changes.settings) {
      setLanguagePreference(readLanguageFromSettingsRecord(changes.settings.newValue));
    }
  };
  onChanged.addListener(activeStorageListener);
}

export function disposeI18nStorageListener(): void {
  const onChanged = globalThis.chrome?.storage?.onChanged;
  if (activeStorageListener && onChanged?.removeListener) {
    onChanged.removeListener(activeStorageListener);
  }
  activeStorageListener = null;
}

export async function initI18n(): Promise<LanguagePreference> {
  attachI18nStorageListener();
  try {
    const storageLocal = globalThis.chrome?.storage?.local;
    if (storageLocal?.get) {
      const result = await new Promise<Record<string, unknown>>(resolve => {
        let settled = false;
        const finish = (val: unknown) => {
          if (settled) return;
          settled = true;
          resolve((val && typeof val === 'object' ? val : {}) as Record<string, unknown>);
        };
        try {
          const maybePromise = storageLocal.get(['settings'], finish) as unknown;
          if (maybePromise && typeof (maybePromise as Promise<unknown>).then === 'function') {
            (maybePromise as Promise<unknown>).then(finish, () => finish({}));
          }
        } catch {
          finish({});
        }
      });
      const pref = readLanguageFromSettingsRecord(result.settings);
      setLanguagePreference(pref);
      return pref;
    }

    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem('settings');
      const parsed = raw ? JSON.parse(raw) : null;
      const pref = readLanguageFromSettingsRecord(parsed);
      setLanguagePreference(pref);
      return pref;
    }
  } catch {
    // Fall back to automatic detection when storage is inaccessible.
  }
  setLanguagePreference('auto');
  return 'auto';
}
