// @vitest-environment jsdom
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  LOCALE_DEFINITIONS,
  SUPPORTED_LOCALE_CODES,
  detectBrowserLocale,
  getLanguagePreference,
  getResolvedLocale,
  initI18n,
  normalizeLocaleTag,
  setLanguagePreference,
  t,
  tp,
} from '../src/i18n';
import { LOCALE_CATALOGS } from '../src/i18n/locales';
import { DEFAULT_SETTINGS } from '../src/shared/storage';
import { createFirefoxManifest } from '../scripts/firefox-manifest.mjs';
import App from '../src/App';

const PLURAL_SUFFIXES = ['_zero', '_one', '_two', '_few', '_many', '_other'] as const;

const splitPluralKey = (key: string): { root: string; suffix: string } | null => {
  for (const suffix of PLURAL_SUFFIXES) {
    if (key.endsWith(suffix)) {
      return { root: key.slice(0, -suffix.length), suffix };
    }
  }
  return null;
};

const extractPlaceholders = (msg: string): string[] => {
  const matches = msg.match(/\{[a-zA-Z0-9_]+\}/g) ?? [];
  return [...new Set(matches)].sort();
};

describe('i18n locale catalogs and manifest', () => {
  const enCatalog = LOCALE_CATALOGS.en;
  const enKeys = Object.keys(enCatalog);
  const enNonPluralKeys = enKeys.filter(k => !splitPluralKey(k));
  const enPluralRoots = [...new Set(enKeys.map(k => splitPluralKey(k)?.root).filter((x): x is string => Boolean(x)))];

  it('defines all 8 supported languages with native names', () => {
    expect(SUPPORTED_LOCALE_CODES).toEqual(['en', 'ru', 'zh_CN', 'de', 'pt_BR', 'es', 'fr', 'ja']);
    expect(LOCALE_DEFINITIONS.map(d => [d.code, d.nativeName])).toEqual([
      ['en', 'English'],
      ['ru', 'Русский'],
      ['zh_CN', '简体中文'],
      ['de', 'Deutsch'],
      ['pt_BR', 'Português (Brasil)'],
      ['es', 'Español'],
      ['fr', 'Français'],
      ['ja', '日本語'],
    ]);
  });

  it('configures manifest.json and Firefox manifest for WebExtensions localization', () => {
    const manifest = JSON.parse(readFileSync(resolve(process.cwd(), 'public/manifest.json'), 'utf8'));
    expect(manifest.default_locale).toBe('en');
    expect(manifest.name).toBe('__MSG_extName__');
    expect(manifest.description).toBe('__MSG_extDescription__');

    const firefoxManifest = createFirefoxManifest(manifest);
    expect(firefoxManifest.default_locale).toBe('en');
    expect(firefoxManifest.description).toBe('__MSG_extDescription__');
    expect(firefoxManifest.browser_specific_settings.gecko.id).toBe('movechat@vc067.github.io');
  });

  it.each(SUPPORTED_LOCALE_CODES)('has complete keys, CLDR plural forms, and matching placeholders for %s', (locale) => {
    const catalog = LOCALE_CATALOGS[locale];
    expect(catalog.extName?.message).toMatch(/^MoveChat/);
    expect(catalog.extName.message.length).toBeLessThanOrEqual(75);
    expect(catalog.extDescription.message.length).toBeLessThanOrEqual(132);

    // Non-plural key parity
    for (const key of enNonPluralKeys) {
      expect(catalog[key], `Missing key "${key}" in ${locale}`).toBeDefined();
      expect(catalog[key].message.trim().length, `Empty message for "${key}" in ${locale}`).toBeGreaterThan(0);
      expect(extractPlaceholders(catalog[key].message)).toEqual(extractPlaceholders(enCatalog[key].message));
    }

    // Plural root parity & CLDR categories
    const requiredCategories: Record<string, string[]> = {
      en: ['_one', '_other'],
      ru: ['_one', '_few', '_many', '_other'],
      zh_CN: ['_other'],
      de: ['_one', '_other'],
      pt_BR: ['_one', '_other'],
      es: ['_one', '_other'],
      fr: ['_one', '_other'],
      ja: ['_other'],
    };

    for (const root of enPluralRoots) {
      const enRef = enCatalog[`${root}_other`] ?? enCatalog[`${root}_one`];
      const expectedPlaceholders = extractPlaceholders(enRef.message);
      for (const suffix of requiredCategories[locale]) {
        const fullKey = `${root}${suffix}`;
        expect(catalog[fullKey], `Missing plural key "${fullKey}" in ${locale}`).toBeDefined();
        expect(catalog[fullKey].message.trim().length, `Empty plural message "${fullKey}" in ${locale}`).toBeGreaterThan(0);
        expect(extractPlaceholders(catalog[fullKey].message)).toEqual(expectedPlaceholders);
      }
    }

    // No stray unknown keys
    for (const key of Object.keys(catalog)) {
      const parsed = splitPluralKey(key);
      if (parsed) {
        expect(enPluralRoots, `Unexpected plural key "${key}" in ${locale}`).toContain(parsed.root);
      } else {
        expect(enNonPluralKeys, `Unexpected key "${key}" in ${locale}`).toContain(key);
      }
    }
  });
});

describe('i18n detection, pluralization, fallback, and persistence', () => {
  beforeEach(() => {
    setLanguagePreference('auto');
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setLanguagePreference('auto');
  });

  it('normalizes browser locale tags accurately and falls back cleanly', () => {
    expect(normalizeLocaleTag('en-US')).toBe('en');
    expect(normalizeLocaleTag('ru-RU')).toBe('ru');
    expect(normalizeLocaleTag('ru')).toBe('ru');
    expect(normalizeLocaleTag('zh-CN')).toBe('zh_CN');
    expect(normalizeLocaleTag('zh_CN')).toBe('zh_CN');
    expect(normalizeLocaleTag('zh-Hans-CN')).toBe('zh_CN');
    expect(normalizeLocaleTag('zh-SG')).toBe('zh_CN');
    expect(normalizeLocaleTag('zh')).toBe('zh_CN');
    expect(normalizeLocaleTag('zh-TW')).toBeNull();
    expect(normalizeLocaleTag('zh-HK')).toBeNull();
    expect(normalizeLocaleTag('zh-Hant')).toBeNull();
    expect(normalizeLocaleTag('de-DE')).toBe('de');
    expect(normalizeLocaleTag('de-AT')).toBe('de');
    expect(normalizeLocaleTag('pt-BR')).toBe('pt_BR');
    expect(normalizeLocaleTag('pt')).toBe('pt_BR');
    expect(normalizeLocaleTag('es-419')).toBe('es');
    expect(normalizeLocaleTag('fr-CA')).toBe('fr');
    expect(normalizeLocaleTag('ja')).toBe('ja');
    expect(normalizeLocaleTag('ja-JP')).toBe('ja');
    expect(normalizeLocaleTag('ko-KR')).toBeNull();
    expect(normalizeLocaleTag('uk')).toBeNull();
    expect(normalizeLocaleTag('')).toBeNull();
  });

  it('detects chrome.i18n.getUILanguage() first and falls back to English for unsupported languages', () => {
    vi.stubGlobal('chrome', {
      i18n: { getUILanguage: () => 'ru-RU' },
    });
    expect(detectBrowserLocale()).toBe('ru');
    expect(getResolvedLocale()).toBe('ru');

    vi.stubGlobal('chrome', {
      i18n: { getUILanguage: () => 'ko' },
    });
    vi.stubGlobal('navigator', { language: 'ko', languages: ['ko'] });
    expect(detectBrowserLocale()).toBe('en');
  });

  it('formats Russian, Portuguese, Chinese, Japanese, and English plurals accurately', () => {
    expect(tp('count_chats', 1, undefined, 'ru')).toBe('1 чат');
    expect(tp('count_chats', 2, undefined, 'ru')).toBe('2 чата');
    expect(tp('count_chats', 5, undefined, 'ru')).toBe('5 чатов');
    expect(tp('count_chats', 21, undefined, 'ru')).toBe('21 чат');

    expect(tp('count_chats', 0, undefined, 'pt_BR')).toBe('0 chats');
    expect(tp('count_chats', 1, undefined, 'pt_BR')).toBe('1 chat');
    expect(tp('count_chats', 2, undefined, 'pt_BR')).toBe('2 chats');

    expect(tp('count_messages', 1, undefined, 'zh_CN')).toBe('1 条消息');
    expect(tp('count_messages', 5, undefined, 'zh_CN')).toBe('5 条消息');

    expect(tp('count_messages', 1, undefined, 'ja')).toBe('1 件のメッセージ');
    expect(tp('count_messages', 5, undefined, 'ja')).toBe('5 件のメッセージ');

    expect(tp('count_messages', 1, undefined, 'en')).toBe('1 message');
    expect(tp('count_messages', 2, undefined, 'en')).toBe('2 messages');
  });

  it('falls back to English for missing keys and preserves literal $ in interpolated values', () => {
    expect(t('nonexistent_key_xyz')).toBe('nonexistent_key_xyz');
    expect(t('common_no_matches', { query: '$100 $& test' }, 'en')).toBe('No matches for "$100 $& test"');
  });

  it('persists and syncs language preference via chrome.storage and storage.onChanged', async () => {
    let changeListener: ((changes: Record<string, { newValue?: unknown }>, area: string) => void) | undefined;
    vi.stubGlobal('chrome', {
      i18n: { getUILanguage: () => 'en-US' },
      storage: {
        local: {
          get: (_keys: string[], cb: (res: Record<string, unknown>) => void) => {
            cb({ settings: { language: 'de', theme: 'dark', autoSend: true } });
          },
        },
        onChanged: {
          addListener: (fn: typeof changeListener) => { changeListener = fn; },
          removeListener: vi.fn(),
        },
      },
    });

    const loaded = await initI18n();
    expect(loaded).toBe('de');
    expect(getLanguagePreference()).toBe('de');
    expect(getResolvedLocale()).toBe('de');
    expect(document.documentElement.lang).toBe('de');

    changeListener?.({ settings: { newValue: { language: 'ru' } } }, 'local');
    expect(getLanguagePreference()).toBe('ru');
    expect(getResolvedLocale()).toBe('ru');
    expect(document.documentElement.lang).toBe('ru');
  });

  it('migrates legacy settings without language to auto and updates popup UI immediately on switch', async () => {
    const legacySettings = {
      theme: 'light',
      autoSend: true,
      handoffTemplatePdf: DEFAULT_SETTINGS.handoffTemplatePdf,
      handoffTemplateMd: DEFAULT_SETTINGS.handoffTemplateMd,
      aiSummary: DEFAULT_SETTINGS.aiSummary,
    };
    localStorage.setItem('settings', JSON.stringify(legacySettings));
    localStorage.setItem('sessions', JSON.stringify([]));
    vi.stubGlobal('navigator', { language: 'en-US', languages: ['en-US'] });

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(App));
    });
    await act(async () => {
      await new Promise(r => setTimeout(r, 20));
    });

    expect(container.textContent).toContain('No saved sessions yet');

    // Open Settings
    const settingsBtn = container.querySelector('button[aria-label="Settings"]') as HTMLButtonElement;
    expect(settingsBtn).toBeTruthy();
    await act(async () => {
      settingsBtn.click();
    });

    const langSelect = container.querySelector('select[aria-label="Language"]') as HTMLSelectElement;
    expect(langSelect).toBeTruthy();
    expect(langSelect.value).toBe('auto');

    // Switch immediately to Russian
    await act(async () => {
      langSelect.value = 'ru';
      langSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });

    expect(document.documentElement.lang).toBe('ru');
    expect(container.textContent).toContain('Язык');
    expect(container.textContent).toContain('Сохранить настройки');

    const persisted = JSON.parse(localStorage.getItem('settings') || '{}');
    expect(persisted.language).toBe('ru');
    expect(persisted.autoSend).toBe(true);

    // Navigate back and verify home view is immediately in Russian
    const backBtn = container.querySelector('button[aria-label="Назад"]') as HTMLButtonElement;
    expect(backBtn).toBeTruthy();
    await act(async () => {
      backBtn.click();
    });
    expect(container.textContent).toContain('Сохранённых чатов пока нет');

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });
});
