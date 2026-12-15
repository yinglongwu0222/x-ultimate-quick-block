<div align="center">

<img src="./assets/banner.svg" alt="X Ultimate Quick Block" width="100%" />

<br />

# X Ultimate Quick Block

**Stop clicking `···` → hunting for "Block @user" → clicking "Block" again on every spam bot in your For You feed.**

100% Native X Pipeline · Dual-Stack `xweb` (XDS / Base UI) & Classic `rweb` · Zero-Flicker One-Click Execution · Following Guard · True Undo

<br />

[![Install Userscript](https://img.shields.io/badge/⚡_One--Click_Install-v2.0.0-f4212e?style=for-the-badge&logo=tampermonkey&logoColor=white)](https://raw.githubusercontent.com/yinglongwu0222/x-ultimate-quick-block/main/x-ultimate-quick-block.user.js)
&nbsp;
[![Dual-Stack X UI](https://img.shields.io/badge/X_UI-xweb_(XDS)_%2B_Classic_rweb-00ba7c?style=for-the-badge)](#-core-capabilities)
&nbsp;
[![License](https://img.shields.io/badge/License-Non--Commercial_Open_Source-f59e0b?style=for-the-badge)](#-license--non-commercial-terms)
&nbsp;
[![Zero Dependencies](https://img.shields.io/badge/Zero_Dependencies-Pure_DOM-1d9bf0?style=for-the-badge)](#)

<br />

[✨ Why This Exists](#-why-this-exists) ·
[🚀 30-Second Install](#-30-second-install) ·
[🧠 Core Architecture](#-core-capabilities) ·
[⌨️ Hotkeys & Gestures](#-keyboard-shortcuts--mouse-gestures) ·
[🛡️ Safety & Rate Limits](#-account-safety--rate-limit-guidelines) ·
[⚖️ Non-Commercial License](#-license--non-commercial-terms)

</div>

---

## 🎯 Why This Exists

Cleaning up bots, engagement bait, and crypto spam on **X (`x.com`)** forces you through the same tedious three-click ritual every single time:

> Click **`···`** on a post → scan down a dozen menu items for **`⊘ Block @handle`** → wait for the modal backdrop → click the red **`Block`** confirmation button.

Most quick-block scripts cut corners in dangerous ways: they forge raw REST requests missing X's dynamic `x-client-transaction-id` (triggering 403/429 lockouts), cache stale handles in closures that misfire when X's virtualized timeline recycles DOM nodes, confuse reposters with post authors, or leave you with zero undo path after an accidental click.

**X Ultimate Quick Block feels like a first-party power-user shortcut shipped by X itself: one click, ~100ms, zero flicker, strictly native, guarded against misclicks, and fully undoable.**

| Dimension | Native X Web UI | Typical Quick-Block Scripts | ⚡ X Ultimate Quick Block v2.0 |
| :--- | :--- | :--- | :--- |
| **X Frontend Support** | New `xweb` & classic `rweb` | Broken after X's late-2026 `xweb` / XDS redesign | **Full Dual-Stack auto-detection: supports both new `xweb` (XDS / Base UI / Relay) & classic `rweb`** |
| **Execution Channel** | 3 manual clicks | Hardcoded API calls prone to signature breakage & rate flags | **Default Stealth Native Pipeline: 100% X's own live client signature & Relay/Redux store sync** |
| **Global Language Support** | Single UI locale | English-only string matching breaks worldwide | **Language-agnostic `icon-block` detection + 15+ locale fallbacks + built-in EN / JA / ZH panel** |
| **Visual Experience** | Menu + dark modal backdrop flash | Fixed `sleep(500)` delays with jarring popup flicker | **`MutationObserver`-driven targeted stealth layer (Base UI & `#layers`) — ~100ms, 0 flicker** |
| **Native UI Craft** | No dedicated shortcut | Clunky text badges or icons that look identical to Grok | **Pixel-matched `32px` circular button beside `···` with soft crimson tint & icon switcher** |
| **Virtualization & Repost Safety** | — | Stale closure handles; misblocks reposters or recycled rows | **Live click-time DOM + Relay store + React Fiber repost unwrapping + strict `@handle` verification** |
| **Misclick Guard & Undo** | Toast vanishes in seconds | No guard, no history, no recovery | **Following Guard modal + Whitelist + hover-pause Toast + `Alt+Z` multi-step official undo** |
| **CSP & Privacy Hygiene** | — | `innerHTML` injection & noisy globals | **100% pure DOM (`zero innerHTML / zero eval`) · 100% local storage · zero telemetry** |

---

## ⚙️ Architecture Overview

```mermaid
flowchart LR
    A["Click ⊘ beside post / profile<br/>(or Hover + Shift+B)"] --> B{"Safety Shield<br/>Self / Whitelist / Following"}
    B -- "Self or Whitelisted" --> C["Blocked by Guard<br/>Never misfires"]
    B -- "Followed Account" --> D["Following Guard Prompt<br/>(Shift+Click bypasses)"]
    B -- "Cleared" --> E["Serialized Pacing Queue<br/>(3 Pacing Tiers + 429 Breaker)"]
    E --> F{"Engine Mode"}
    F -- "Stealth Native (Default)" --> G["Zero-flicker native menu flow<br/>Verifies @handle & dialog"]
    F -- "Confirm Dialog" --> H["Opens X's native red prompt<br/>Manual final confirmation"]
    F -- "Direct API" --> I["Official blocks/create.json<br/>(/i/api + api.x.com) + Native Fallback"]
    G & I --> J["Cascade-collapse same-author posts<br/>Log to Ledger + Hover-Pause Undo Toast"]
    J -- "Undo / Alt+Z" --> K["Native / Sonner Toast, Profile Unblock<br/>or Official blocks/destroy.json"]
```

---

## 🧠 Core Capabilities

### 1. 👻 Dual-Stack Tri-Mode Native Engine (`xweb` + `rweb`)
- **Automatic Dual-Stack Detection**: Automatically detects whether X serves you the new **`xweb`** rewrite (TanStack Start + React/Relay + XDS / Base UI / Sonner) or classic **`rweb`** (React Native Web), adapting DOM injection, Base UI portals vs `#layers`, Sonner vs legacy toasts, and `api.x.com` vs `/i/api/` transparently — live status shown in the Shield diagnostics panel.
- **Stealth Native Pipeline *(Default & Recommended)***: Uses event-driven `MutationObserver` automation to drive X's own `···` → `Block @user` → `Confirm` sequence behind a temporary ~100ms targeted stealth layer. Because X's own frontend executes the mutation, it automatically carries live `x-client-transaction-id` headers, updates X's Relay/Redux timeline store cleanly, and preserves scroll position without viewport jitter.
- **Confirm Dialog Mode**: Jumps directly to X's official red confirmation dialog so you always have a manual final check (also available on the fly in any mode via **`Alt + Click`**).
- **Direct REST API Mode**: Calls X's official `/1.1/blocks/create.json` endpoint (trying same-origin `/i/api` with automatic `api.x.com` fallback on `xweb`) using passively captured live Bearer & `ct0` session tokens, falling back to the Stealth Native pipeline if an endpoint rejects the call.

### 2. 🎨 Pixel-Matched Multi-Surface Integration (Lights Out · Dim · Light)
- **Timelines, Search, Lists & Replies**: Walks both XDS/Tailwind (`xweb`) and React Native Web (`rweb`) flex rows to mount cleanly beside `···` (`icon-more-dots-hor` / `caret`) with zero vertical shift, while automatically skipping nested `<article>` wrappers and embedded quote frames (`[data-slot="embedded-tweet-frame"]`).
- **Unmistakable Beside Grok**: Defaults to a tasteful subtle crimson tint (`⊘`) so you never confuse it with X's neutral-gray Grok icon right next to it — customizable inside the panel:
  - **Icon glyph**: `⊘ Native Block Ring` or `User-X Icon`
  - **Color tone**: `Soft Crimson` or `Neutral Gray (crimson on hover)`
  - **Visibility**: `Always visible (subtle)` or `Show on post hover only`
  - **Layout**: `Single ⊘` or `Dual button (+ Native Mute / + Not Interested)`
- **Full Surface Coverage** *(each individually toggleable)*: Profile headers (beside `···`), **Who to Follow** / **Relevant People** sidebars & user lists, and profile **Hover Cards**.
- **Auto Three-Theme Sync**: Automatically detects and adapts to X's **Lights Out (`#000`)**, **Dim (`#15202b`)**, and **Light (`#fff`)** themes.

### 3. 🛡️ Zero-Misblock Safety Shield & Rate-Limit Protection
- **Live Click-Time Author Resolution**: Resolves author metadata fresh on every click using DOM + `xweb` Relay store + React Fiber (automatically unwrapping repost wrappers and ignoring nested quote-tweets) + a `document-start` read-only GraphQL user cache (`api.x.com/graphql/` & `/i/api/graphql/`) — 100% immune to virtualized DOM recycling.
- **Hard Safety Invariants**: Detects your signed-in identity via `xweb` router context, `twid` cookie, and left-rail navigation so it never mounts on or blocks your own posts; strictly verifies the menu `@handle` and confirmation dialog heading before confirming.
- **Following Protection Guard & Whitelist**: Prompts before blocking any account you follow (hold `Shift + Click` to bypass, or add accounts to your permanent whitelist with one click).
- **Serialized Pacing Queue & HTTP 429 Circuit Breaker**: Rapidly clicking multiple posts queues them sequentially with human-like randomized jitter (`Fast 40ms` / `Balanced 260ms` / `Safe 650ms`). If X returns HTTP `429`, the queue automatically trips into a safety cooldown.

### 4. ↺ Multi-Step Official Undo, Block Ledger & Truly Global i18n
- **Hover-Pause Glassmorphism Toast**: Displays a progress-bar toast that pauses when hovered, with an instant **Undo** button (`Alt + Z` supports multi-step undo — triggering X's live Sonner/native Undo or profile native unblock first, then falling back to official `blocks/destroy.json`).
- **Searchable Block Ledger & Backup**: Records blocked/muted accounts with display name, `@handle`, UID, channel, timestamp, and optional 80-character post snippet. Includes live search, **one-click Unblock** right inside the ledger, **CSV export (UTF-8 BOM)**, full **JSON backup & restore**, and real-time cross-tab sync (preserving all v1.0 settings & history seamlessly).
- **Worldwide X Compatibility**: On `xweb`, Block menu & confirmation targeting uses language-agnostic `icon-block` SVG hooks and `.bg-btn-destructive` modal matching — working in **every X language on Earth** — backed by 15+ locale text matchers (`EN`, `JA`, `KO`, `ZH`, `DE`, `FR`, `ES`, `PT`, `IT`, `NL`, `PL`, `TR`, `RU`, `UK`, `ID`, `VI`, `AR`, `TH`) and a built-in `Auto / English / 日本語 / 简体中文` control panel.
- **Minimalist Mode**: Hide the draggable bottom-left floating pill for zero extra chrome — press **`Alt + X`** or use the Tampermonkey menu anytime.

---

## 🚀 30-Second Install

### Prerequisites
Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/) in Chrome, Edge, Arc, Brave, Firefox, or Safari.

### Option 1: One-Click Install *(Recommended — Automatic Updates)*
Click the link below and hit **Install** in your userscript manager:

👉 **[⚡ Install x-ultimate-quick-block.user.js (v2.0.0)](https://raw.githubusercontent.com/yinglongwu0222/x-ultimate-quick-block/main/x-ultimate-quick-block.user.js)**

### Option 2: Manual Install
1. Open [`x-ultimate-quick-block.user.js`](./x-ultimate-quick-block.user.js) and copy the full source.
2. In Tampermonkey, choose **Create a new script**, paste, and save.
3. Reload [x.com](https://x.com/home) — the native `⊘` button appears beside `···` on every post.

---

## ⌨️ Keyboard Shortcuts & Mouse Gestures

> All keyboard shortcuts automatically stand down while typing in composers, reply boxes, search inputs, or `contenteditable` fields.

| Action / Shortcut | Behavior |
| :--- | :--- |
| **Left-click `⊘`** | Execute native block using your active engine mode (default: zero-flicker stealth) |
| **Right-click `⊘`** | Trigger native **Mute** instead of Block *(configurable)* |
| **`Shift + Click ⊘`** | Temporarily bypass the Following Protection Guard |
| **`Alt + Click ⊘`** | Temporarily open X's native red confirmation dialog |
| **`Shift + B`** | **Hover-Block**: block the author of whichever post or user cell your cursor is hovering |
| **`Alt + Z`** | **Multi-Step Undo**: revert the most recent block or mute via X's official channel |
| **`Alt + X`** | Toggle the three-tab Control Panel (**Engine · Ledger · Shield**) |
| **`Esc`** | Close the Control Panel or Following Guard modal |

---

## 🛡️ Account Safety & Rate-Limit Guidelines

1. **Stay on Stealth Native *(Default)***: Running through X's own UI handler guarantees authentic client telemetry, official headers, and Relay/Redux store consistency across both `xweb` and `rweb`.
2. **Pace Heavy Cleanup Sessions**: If you are cleaning out dozens of spam bots in a row, use **`Balanced (260ms)`** or **`Safe (650ms)`** pacing. If X returns HTTP `429`, let the built-in cooldown finish before resuming.
3. **Keep Following Guard Enabled**: It prevents accidental clicks on accounts you actually follow while letting you intentionally bypass with `Shift + Click`.

---

## 🧩 Engineering Notes

- **Zero `innerHTML` / Zero `eval`**: Every element and SVG icon is constructed via pure `document.createElement` / `document.createElementNS` and `textContent`, remaining completely immune to X's strict Content Security Policy and Trusted Types enforcement.
- **Zero-Mutation Passive Network Observer**: Wraps `fetch` using read-only `response.clone()` and tracks `XMLHttpRequest` metadata inside a private `WeakMap` without attaching any custom properties to native XHR instances or mutating outgoing requests.
- **Fail-Safe Stealth Watchdog**: Every stealth native sequence runs inside a `try / finally` block backed by a hard 2.8-second timeout watchdog so neither X's `#layers` container (`rweb`) nor Base UI portals (`xweb`) can ever remain hidden under any error condition.
- **100% Local & Private**: Settings, whitelists, and block history are stored strictly in your browser's local Tampermonkey storage — **zero external servers, zero analytics, zero tracking**.

---

## ⚖️ License & Non-Commercial Terms

This project is released under a **[Non-Commercial Open Source License](./LICENSE)** (free and open for personal use; **strictly non-commercial**):

- ✅ **Permitted**: Personal use, studying the source code, forking, and non-commercial modification or sharing with attribution and a link back to this repository.
- ❌ **Prohibited**: Any commercial exploitation, including selling or paywalling the script, bundling it in paid courses/communities/VIP groups, offering paid moderation or mass-blocking services/SaaS built on it, or stripping copyright notices.

### Disclaimer
This userscript is an independent client-side convenience tool provided for personal productivity and educational study. It runs exclusively inside your local browser and never collects or transmits credentials or personal data. You are responsible for complying with X's Terms of Service and using reasonable operation rates.

---

<div align="center">

If this saves you hundreds of tedious three-click blocks on X 🎯

**Consider dropping a ⭐ Star to support the project!**

</div>

Maintained by [@yinglongwu0222](https://github.com/yinglongwu0222)
