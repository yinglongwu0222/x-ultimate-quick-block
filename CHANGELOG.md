# Changelog

## v1.0.0 (2026-12-02)
- **Initial Release**: Native one-click block & mute shortcut engine for X (`x.com` / `twitter.com`), injecting a pixel-matched `⊘` button beside the top-right overflow (`...`) menu across timelines, search results, replies, profile headers, Who to Follow sidebars (`UserCell`), and hover cards (`HoverCard`).
- **Tri-Mode Native Engine**:
  - **Stealth Native Pipeline (Default)**: Event-driven `MutationObserver` automation through X's official overflow menu and confirmation sheet with a zero-flicker stealth layer, preserving authentic client signatures and live Redux store synchronization.
  - **Confirm Dialog Mode**: Jumps straight to X's native red confirmation prompt (also available on demand via `Alt + Click`).
  - **Direct REST API Mode**: Calls X's same-origin `/i/api/1.1/blocks/create.json` with automatic fallback to the stealth native pipeline.
- **Zero-Misblock Safety Architecture**: Live click-time resolution via DOM + React Fiber (unwraps reposts and ignores quoted tweets) + `document-start` read-only GraphQL user cache; self-account immunity, menu handle verification, dialog safety verification, Following Protection Guard (`Shift + Click` to bypass), and persistent handle whitelist.
- **Rate-Limit Circuit Breaker**: Serialized pacing queue (`Fast` / `Balanced` / `Safe`) with automatic HTTP `429` cooldown detection.
- **Undo, Ledger & Global i18n**: Hover-pause glassmorphism toast with multi-step official undo (`Alt + Z`), hover-block hotkey (`Shift + B`), draggable floating pill & three-tab control panel (`Alt + X`), searchable block ledger with one-click unblock, CSV/JSON export & import, cross-tab sync, adaptive Lights Out / Dim / Light theming, built-in `Auto / English / 日本語 / 简体中文` UI localization, and 100% pure DOM zero-`innerHTML` CSP/Trusted Types safety.
