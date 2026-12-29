# Changelog

## v2.2.0 (2026-12-29)
- **On-Demand GitHub Update Check**:
  - Added a bilingual userscript menu command (`🔄 Check for Updates` / `🔄 检查更新`) that checks `raw.githubusercontent.com` strictly on user request (zero background polling) and renders a native glassmorphism toast with a one-click **Update Now** link when a newer version is available.

## v2.1.1 (2026-12-28)
- **Platform-First Auto Locale on X (EN/ZH Bilingual)**:
  - Restored platform-first detection for `Auto` mode (`document.documentElement.dataset.appLanguage` → `document.documentElement.lang` → OS/browser `navigator.languages` / `navigator.language` fallback) so the script's EN/ZH interface naturally aligns with X's own display language while preserving manual `English` / `简体中文` overrides and all 15+ locale DOM block matchers.
  - Added a live `<html lang>` / `data-app-language` `MutationObserver` alongside `languagechange` so switching X's display language or late hydration immediately refreshes the panel, floating pill, Tampermonkey menu commands, and injected button tooltips.

## v2.1.0 (2026-12-27)
- **Unified EN/ZH Bilingual UI (OS/Browser System Default)**:
  - Streamlined UI localization to pure English / Simplified Chinese (`Auto` / `English` / `简体中文`); legacy `uiLang: 'ja'` preferences cleanly fall back to `'auto'` via config sanitization while preserving all 15+ locale X DOM menu/dialog matchers intact.
  - Replaced webpage-based language detection (`document.documentElement.lang` / `dataset.appLanguage`) with OS/browser system default detection (`navigator.languages` → `navigator.language`) and added a live `languagechange` listener for automatic updates in `Auto` mode.
- **Bilingual Metadata & Live Menu Command Refresh**:
  - Added `@name:zh-CN`, `@name:zh`, `@description:zh-CN`, `@description:zh` userscript metadata and `@grant GM_unregisterMenuCommand`.
  - Upgraded `registerTampermonkeyMenu()` to track command IDs, unregister old entries, and live re-register all menu commands in the active language on language switch, JSON backup import, cross-tab config sync, and browser `languagechange`.
- **Full Localization Audit & Live Injected Tooltip Refresh**:
  - Localized remaining diagnostics values (`XWEB`/`RWEB` frontend engine labels and Lights Out / Dim / Light theme labels), history fallback labels, and icon-only button `aria-label` attributes.
  - Added locale tracking (`data-xqb-lang`) to all injected button slots across timelines, profile headers, user cells, and hover cards so switching language immediately updates tooltips and accessibility labels across the active page.

## v2.0.0 (2026-12-15)
- **Full Dual-Stack Support (`xweb` + `rweb`)**: Re-engineered DOM detection, injection, and automation to natively support X's late-2026 **`xweb`** frontend rewrite (TanStack Start + React/Relay + XDS / Base UI / Sonner) alongside classic **`rweb`**, with automatic stack detection displayed in the Shield diagnostics panel.
- **New `xweb` Surface & Portal Support**:
  - Anchors cleanly on outer `<article>` posts without duplicating on nested `<article>` wrappers or embedded quote frames (`[data-slot="embedded-tweet-frame"]`).
  - Locates the `xweb` overflow menu trigger (`icon-more-dots-hor` / `button[data-slot="xds-menu-trigger"]`) across timelines, focused posts, profile headers (`--profile-avatar-size`), Who to Follow / Relevant People / follower lists (`[data-who-to-follow]`, `[data-href]`), and Base UI profile hover cards.
  - Drives `[data-base-ui-portal]` menus (`[data-slot="xds-menu-content"]` / `[data-slot="xds-menu-item"]`) and modal dialogs (`[role="dialog"][data-slot="xds-modal-surface"]`) behind a targeted zero-flicker stealth layer, with pointer-sequence fallback for Base UI triggers.
  - Supports suppressing and triggering native Undo on `xweb`'s Sonner toast (`[data-sonner-toast]`).
- **Relay Store & `api.x.com` Network Integration**:
  - Connects read-only to `xweb`'s TanStack Router / Relay store for authoritative signed-in identity (`viewerId` / `viewerScreenName`, self-block immunity), repost unwrapping, `userId`, avatar, and Following Guard status.
  - Expanded passive network observer and REST fallback to cover both `https://api.x.com/` (`xweb`) and same-origin `/i/api/` (`rweb`).
- **Worldwide Language-Agnostic Block Engine**:
  - Uses `icon-block` SVG hooks and `.bg-btn-destructive` modal targeting on `xweb` so one-click blocking works in **every X language worldwide**, backed by expanded 15+ locale text matchers (including conversation-mute exclusion and `xweb` profile blocked-state detection) and `document.documentElement.dataset.appLanguage` auto-detection.
- **Seamless Upgrade**: Preserves all v1.0.0 settings, whitelist entries, block ledger history, and stats with zero data loss.

## v1.0.0 (2026-12-02)
- **Initial Release**: Native one-click block & mute shortcut engine for X (`x.com` / `twitter.com`), injecting a pixel-matched `⊘` button beside the top-right overflow (`...`) menu across timelines, search results, replies, profile headers, Who to Follow sidebars (`UserCell`), and hover cards (`HoverCard`).
- **Tri-Mode Native Engine**:
  - **Stealth Native Pipeline (Default)**: Event-driven `MutationObserver` automation through X's official overflow menu and confirmation sheet with a zero-flicker stealth layer, preserving authentic client signatures and live Redux store synchronization.
  - **Confirm Dialog Mode**: Jumps straight to X's native red confirmation prompt (also available on demand via `Alt + Click`).
  - **Direct REST API Mode**: Calls X's same-origin `/i/api/1.1/blocks/create.json` with automatic fallback to the stealth native pipeline.
- **Zero-Misblock Safety Architecture**: Live click-time resolution via DOM + React Fiber (unwraps reposts and ignores quoted tweets) + `document-start` read-only GraphQL user cache; self-account immunity, menu handle verification, dialog safety verification, Following Protection Guard (`Shift + Click` to bypass), and persistent handle whitelist.
- **Rate-Limit Circuit Breaker**: Serialized pacing queue (`Fast` / `Balanced` / `Safe`) with automatic HTTP `429` cooldown detection.
- **Undo, Ledger & Global i18n**: Hover-pause glassmorphism toast with multi-step official undo (`Alt + Z`), hover-block hotkey (`Shift + B`), draggable floating pill & three-tab control panel (`Alt + X`), searchable block ledger with one-click unblock, CSV/JSON export & import, cross-tab sync, adaptive Lights Out / Dim / Light theming, built-in `Auto / English / 日本語 / 简体中文` UI localization, and 100% pure DOM zero-`innerHTML` CSP/Trusted Types safety.
