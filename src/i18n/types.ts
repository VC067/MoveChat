export const SUPPORTED_LOCALE_CODES = [
  'en',
  'ru',
  'zh_CN',
  'de',
  'pt_BR',
  'es',
  'fr',
  'ja',
] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALE_CODES)[number];
export type LanguagePreference = 'auto' | SupportedLocale;

export interface LocaleDefinition {
  code: SupportedLocale;
  nativeName: string;
  intlLocale: string;
}

export interface WebExtensionMessage {
  message: string;
  description?: string;
}

export type MessageCatalog = Record<string, WebExtensionMessage>;
export type TranslationParams = Record<string, string | number>;
