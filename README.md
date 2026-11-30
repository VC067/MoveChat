<div align="center">

  # MoveChat
  ### **Seamlessly Transfer, Export, and Resume AI Conversations Across Platforms**

  <br/>

  <p align="center">
    <img src="MoveChat-video.gif" alt="MoveChat Demo" width="750" style="border-radius: 10px;" />
  </p>

  <br/>

  <p align="center">
    <a href="https://chromewebstore.google.com/detail/cgpfngggfccdpjppachknliainihkbdg?utm_source=item-share-cb"><img src="https://img.shields.io/badge/Chrome%20Web%20Store-4285F4?logo=googlechrome&logoColor=white" alt="Chrome Web Store" /></a>&nbsp;
    <a href="https://addons.mozilla.org/en-US/firefox/addon/movechat/"><img src="https://img.shields.io/badge/Firefox%20Add--ons-FF7139?logo=firefoxbrowser&logoColor=white" alt="Firefox Add-ons" /></a>&nbsp;
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License: MIT" /></a>&nbsp;
    <a href="public/manifest.json"><img src="https://img.shields.io/badge/Manifest-V3-blueviolet.svg" alt="Manifest V3" /></a>&nbsp;
    <a href="https://ko-fi.com/vedcj" target="_blank"><img src="https://img.shields.io/badge/Ko--fi-Buy%20a%20Coffee-72a4f2?logo=kofi&logoColor=white" alt="Buy a Coffee" /></a>&nbsp;
    <img src="https://img.shields.io/badge/Open%20Source-%E2%9D%A4%EF%B8%8F-brightgreen.svg" alt="Open Source" />
  </p>

  <p align="center">
    <strong>Ever got stuck in a long Claude thread and wished you could instantly jump to ChatGPT, Gemini, Perplexity, or DeepSeek without losing text, code blocks, images, or attached files?</strong><br/>
    MoveChat is a free, 100% open-source, privacy-first Chrome &amp; Firefox extension that lets you capture, transfer, and export your AI chats in 1-click.
  </p>

  <p align="center">
    <a href="https://chromewebstore.google.com/detail/cgpfngggfccdpjppachknliainihkbdg?utm_source=item-share-cb">
      <img src="https://img.shields.io/badge/Add%20to%20Chrome-Free%20%26%20Open%20Source-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Install MoveChat on Chrome" />
    </a>
  </p>

</div>

---

## ⭐ Give Us A Star!

If MoveChat helps you switch between AI platforms effortlessly, **please consider giving this repository a ⭐ star!** It helps other developers and AI users discover this open-source tool.

---

## ☕ Buy a Developer a Coffee

Buy a developer a coffee if you found this helpful:

<p align="left">
  <a href="https://ko-fi.com/vedcj" target="_blank">
    <img src="https://storage.ko-fi.com/cdn/kofi3.png?v=3" width="200" height="50" alt="Buy Me a Coffee" />
  </a>
</p>

---

## ✨ Why MoveChat?

| Feature | Description |
| :--- | :--- |
| ⚡ **1-Click Seamless Transfer** | Capture chat threads on one AI platform and resume them instantly on another without losing context. |
| 🔒 **100% Local & Safe** | All data stays strictly in your browser (`chrome.storage.local`). Zero tracking, zero telemetry, zero external servers. |
| 🖼️ **Full Media & File Support** | Automatically extracts code blocks, inline images, generated artifacts, and attached documents during handoff. |
| 📄 **Multi-Format Export** | Export any AI conversation to **Markdown (`.md`)**, **PDF**, or raw **JSON** for offline notes & documentation. |
| 🌍 **Multilingual UI** | Available in 8 languages (`English`, `Русский`, `简体中文`, `Deutsch`, `Português (Brasil)`, `Español`, `Français`, `日本語`) with automatic browser detection and instant switching in Settings. |
| 🧠 **Optional AI Compression** | Summarize long, verbose chat histories using your own API key (OpenAI / Anthropic / Gemini) before transferring. |
| 🛡️ **Manifest V3 Compliant** | Built adhering strictly to Chrome Web Store MV3 security, privacy, and performance guidelines. |

---

## 🌐 Supported Platforms

MoveChat offers full bidirectional capture and handoff across all major AI chat platforms:

| Platform | Capture Session | Resume Chat | Images & Media | File Attachments |
| :--- | :---: | :---: | :---: | :---: |
| **ChatGPT** (`chatgpt.com`) | ✅ | ✅ | ✅ | ✅ |
| **Claude** (`claude.ai`) | ✅ | ✅ | ✅ | ✅ |
| **Gemini** (`gemini.google.com`) | ✅ | ✅ | ✅ | ✅ |
| **Perplexity** (`perplexity.ai`) | ✅ | ✅ | ✅ | ✅ |
| **DeepSeek** (`chat.deepseek.com`) | ✅ | ✅ | ✅ | ✅ |

---

## 🚀 How It Works

```mermaid
graph LR
    A[Active AI Chat<br/>Claude / ChatGPT / Gemini / Perplexity / DeepSeek] -->|1-Click Capture| B(MoveChat Extension)
    B -->|Stored Locally| C[Browser Local Storage<br/>chrome.storage.local]
    C -->|1-Click Resume| D[Target AI Platform<br/>ChatGPT / Claude / Gemini / Perplexity / DeepSeek]
    C -->|Export| E[Markdown .md / PDF / JSON]
```

1. **Capture**: Click **"Capture this session"** in the MoveChat popup while viewing an active conversation. MoveChat safely reads the thread, extracting text, code blocks, images, and attachments.
2. **Store**: Conversations are saved locally on your device in structured JSON format. You can search, review, or organize your session library anytime.
3. **Resume**: Select any target AI platform and click **"Resume in new chat"**. MoveChat automatically opens the target platform, populates the prompt, attaches your files/images, and lets you continue where you left off.

---

## 📦 Installation

### Option 1: Chrome Web Store (Recommended)

Get MoveChat directly from the official Chrome Web Store:

👉 **[Install MoveChat from Chrome Web Store](https://chromewebstore.google.com/detail/cgpfngggfccdpjppachknliainihkbdg?utm_source=item-share-cb)**

---

### Option 2: Build & Load from Source (Developer Mode)

Prebuilt extension ZIPs are available on the [GitHub Releases page](https://github.com/VC067/MoveChat/releases). Extract the Chrome ZIP and load its folder using Developer mode. GitHub Firefox ZIPs are unsigned and intended for temporary testing; use Firefox Add-ons for permanent installation.

1. **Clone the repository:**
   ```bash
   git clone https://github.com/VC067/MoveChat.git
   cd MoveChat
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Build the production extension:**
   ```bash
   npm run build
   ```

4. **Load into Google Chrome:**
   - Open `chrome://extensions` in your browser.
   - Enable **Developer mode** (toggle switch in top right corner).
   - Click **Load unpacked** and select the generated `dist/` directory.

---

## 🛠️ Development & Scripts

```bash
# Start Vite development server
npm run dev

# Type-check and build production bundle (outputs to /dist)
npm run build

# Run capture, Markdown, PDF, and handoff regression tests
npm test

# Build versioned Chrome/Firefox ZIPs, checksums and reviewer sources
npm run build:release

# Lint source files
npm run lint
```

See [RELEASING.md](RELEASING.md) for reproducible packages and store-update instructions. Store versions are published separately from GitHub releases. See [LOCALIZATION.md](LOCALIZATION.md) for adding or improving translations.

---

## 🏗️ Project Architecture

```
MoveChat/
├── src/
│   ├── popup/                  # Extension Popup UI (React + Tailwind CSS)
│   │   ├── components/         # Header, LibraryView, SessionDetailView, SettingsView, etc.
│   │   └── hooks/              # Custom Chrome Storage & Capture Hooks
│   ├── content/                # Content Scripts (Runs on AI web apps)
│   │   ├── scrapers/           # ChatGPT, Claude, Gemini, Perplexity & DeepSeek scrapers
│   │   ├── injectors/          # Prompt & file injectors for each target platform
│   │   ├── capture-context.ts  # Capture provenance & active-tab checks
│   │   ├── dom.ts              # DOM parsing & HTML-to-Markdown converter
│   │   ├── index.ts            # Content script entry point & message listener
│   │   └── storage.ts          # Content script storage helper
│   ├── background/             # Background Script (Tab navigation, CORS proxy & session jobs)
│   │   ├── capture.ts          # Tab capture orchestration
│   │   ├── index.ts            # Extension entry point
│   │   └── session-jobs.ts     # Resilient capture jobs
│   ├── i18n/                   # Localization runtime, locale detection & pluralization
│   └── shared/                 # Core Utilities & Types
│       ├── types.ts            # Data interfaces (Session, Message, AttachedFile)
│       ├── storage.ts          # Chrome storage wrapper
│       ├── markdown.ts         # Markdown exporter
│       └── pdf.ts              # PDF exporter (jsPDF)
├── public/
│   ├── _locales/               # WebExtension translation catalogs (8 languages)
│   └── manifest.json           # Extension Manifest V3 configuration
├── scripts/                    # Release packaging & Firefox manifest conversion
├── tests/                      # Vitest regression & localization test suite
└── docs/                       # Landing page, privacy policy, and guides (GitHub Pages)
```

---

## 🛡️ Privacy, Safety & Permissions

MoveChat is engineered with a strict **privacy-first principle**:

- 🔒 **Zero Remote Analytics or Tracking**: We do not collect, track, or transmit any user data.
- 💾 **100% On-Device Storage**: All captured sessions, images, settings, and optional API keys remain inside `chrome.storage.local`.
- 🔐 **Scoped Host Permissions**: Host permissions are strictly restricted to supported AI web domains (`chatgpt.com`, `claude.ai`, `gemini.google.com`, `perplexity.ai`, `chat.deepseek.com`) and necessary image CDNs (`*.googleusercontent.com`, `*.oaiusercontent.com`).

| Permission | Purpose |
| :--- | :--- |
| `activeTab` | Read conversation elements on the active tab when requested by the user |
| `storage` | Store chat sessions, settings, and exports locally on your machine |
| `tabs` | Open a new tab when resuming conversations on another platform |
| `scripting` | Inject content scripts for chat scraping and prompt injection |

For complete details, view our [Privacy Policy](https://vc067.github.io/MoveChat/privacy).

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for details.

---

<div align="center">

  ### **Enjoying MoveChat? Don't forget to ⭐ star the repository!**

  [Report Bug](https://github.com/VC067/MoveChat/issues) · [Request Feature](https://github.com/VC067/MoveChat/issues)

  [☕ Buy the developer a coffee](https://ko-fi.com/vedcj)

</div>
