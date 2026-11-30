# MoveChat Localization Guide

MoveChat uses a centralized, WebExtensions-compatible internationalization (`i18n`) system with zero external translation dependencies. All UI strings, error messages, progress states, confirmation dialogs, and manifest descriptions live in standard Chrome/Firefox `messages.json` catalogs under `public/_locales/`.

## Supported Languages

| Code | Language | Native Name | CLDR Plural Keys |
| :--- | :--- | :--- | :--- |
| `en` | English (default) | English | `_one`, `_other` |
| `ru` | Russian | Русский | `_one`, `_few`, `_many`, `_other` |
| `zh_CN` | Simplified Chinese | 简体中文 | `_other` |
| `de` | German | Deutsch | `_one`, `_other` |
| `pt_BR` | Brazilian Portuguese | Português (Brasil) | `_one`, `_other` (optional `_zero`) |
| `es` | Spanish | Español | `_one`, `_other` |
| `fr` | French | Français | `_one`, `_other` |
| `ja` | Japanese | 日本語 | `_other` |

## Architecture Overview

- `public/_locales/<locale>/messages.json` — Single source of truth for manifest localization (`__MSG_extName__` for Chrome and `__MSG_extDescription__` for both browsers) and runtime UI translations across the popup, background worker, and content scripts.
- `src/i18n/types.ts` — Supported locale codes (`SUPPORTED_LOCALE_CODES`) and TypeScript types.
- `src/i18n/locales.ts` — Registry mapping each supported locale to its native display name, BCP-47 `Intl` tag, and imported `messages.json` catalog.
- `src/i18n/index.ts` — Core helpers (`t`, `tp`, `detectBrowserLocale`, `normalizeLocaleTag`, `initI18n`, `setLanguagePreference`).
- `src/i18n/useI18n.ts` — React hook (`useI18n`) backed by `useSyncExternalStore` so language changes apply immediately without reloading the browser or popup.

## Adding Strings for Future Features

1. **Add the English string** to `public/_locales/en/messages.json`:
   ```json
   "my_feature_label": {
     "message": "Export {count} items"
   }
   ```
   - Use `{placeholder}` tokens (not `$PLACEHOLDER$`) for runtime interpolation so WebExtensions manifest validators do not flag unmapped `$` tokens.
   - For count-dependent strings, use plural suffixes (`_one`, `_other`, and `_few`/`_many` in `ru`) and call `tp(baseKey, count, params)`.
2. **Translate the new key** in every other `public/_locales/<locale>/messages.json` file. Missing keys fall back to English at runtime, and `tests/i18n.test.ts` enforces key and placeholder parity across all supported locales.
3. **Consume the key in code**:
   - **React components**:
     ```tsx
     import { useI18n } from '../../i18n/useI18n';

     const { t, tp, intlLocale } = useI18n();
     ```
     Pass `intlLocale` to `toLocaleDateString` / `toLocaleTimeString` so dates match the selected language.
   - **Background or content scripts**:
     ```ts
     import { t, tp } from '../i18n';
     ```
4. **Do not translate**:
   - Conversation contents, exported Markdown/PDF/JSON transcripts, or file attachments.
   - Brand names (`MoveChat`, `GitHub`) and AI platform names (`ChatGPT`, `Claude`, `Gemini`, `Perplexity`, `DeepSeek`, `OpenAI`, `Claude (Anthropic)`).
   - File extensions and format tokens (`.md`, `.json`, `.zip`, `ZIP`, `PDF`, `JSON`, `Markdown`).
5. **Mind popup layout**: The extension popup is `380px` wide. Keep header pills, export buttons, and progress steps concise, and test longer languages (especially German and Russian) against overflow.

## Adding a New Language

Adding a new language requires only a new translation file and minimal registry updates:

1. **Create the translation catalog**: Copy `public/_locales/en/messages.json` to `public/_locales/<locale_code>/messages.json` (using WebExtension locale codes such as `ko`, `it`, or `uk`).
   - Translate every `"message"` value naturally for native speakers.
   - Provide the required CLDR plural suffixes for that language (check `new Intl.PluralRules('<bcp47-tag>')`).
   - Keep `"extName"` and `"extDescription"` translated. Chrome uses these for its title and short description. Keep the title within 75 characters and the description within 132 characters. The Firefox manifest uses the same localized description.
2. **Register the locale code** in `src/i18n/types.ts` by adding `'<locale_code>'` to `SUPPORTED_LOCALE_CODES`.
3. **Register metadata and catalog** in `src/i18n/locales.ts`:
   - Import the new `messages.json`.
   - Add `{ code: '<locale_code>', nativeName: '<Native Name>', intlLocale: '<bcp47-tag>' }` to `LOCALE_DEFINITIONS`.
   - Add the imported JSON to `LOCALE_CATALOGS`.
4. **Optional tag normalization**: If regional or script variants need special mapping (for example `zh-Hans` vs `zh-Hant`), update `normalizeLocaleTag()` in `src/i18n/index.ts`.
5. **Update and run verification**:
   - Add the new locale's CLDR plural expectations in `tests/i18n.test.ts`.
   - Run:
     ```sh
     npm test
     npm run lint
     npm run build
     npm run build:firefox:test
     ```

## Improving Existing Translations

1. Edit the relevant `public/_locales/<locale>/messages.json` file directly.
2. Keep all `{placeholder}` names and untranslatable brand/platform/format tokens intact.
3. Run `npm test` (which validates JSON structure, key parity, CLDR plural completeness, and placeholder parity) and `npm run build` to verify the bundle.
