import en from '../../public/_locales/en/messages.json';
import ru from '../../public/_locales/ru/messages.json';
import zh_CN from '../../public/_locales/zh_CN/messages.json';
import de from '../../public/_locales/de/messages.json';
import pt_BR from '../../public/_locales/pt_BR/messages.json';
import es from '../../public/_locales/es/messages.json';
import fr from '../../public/_locales/fr/messages.json';
import ja from '../../public/_locales/ja/messages.json';
import type { LocaleDefinition, MessageCatalog, SupportedLocale } from './types';

export const LOCALE_DEFINITIONS: readonly LocaleDefinition[] = [
  { code: 'en', nativeName: 'English', intlLocale: 'en' },
  { code: 'ru', nativeName: 'Русский', intlLocale: 'ru' },
  { code: 'zh_CN', nativeName: '简体中文', intlLocale: 'zh-CN' },
  { code: 'de', nativeName: 'Deutsch', intlLocale: 'de' },
  { code: 'pt_BR', nativeName: 'Português (Brasil)', intlLocale: 'pt-BR' },
  { code: 'es', nativeName: 'Español', intlLocale: 'es' },
  { code: 'fr', nativeName: 'Français', intlLocale: 'fr' },
  { code: 'ja', nativeName: '日本語', intlLocale: 'ja' },
];

export const LOCALE_CATALOGS: Record<SupportedLocale, MessageCatalog> = {
  en,
  ru,
  zh_CN,
  de,
  pt_BR,
  es,
  fr,
  ja,
};
