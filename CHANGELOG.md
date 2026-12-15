# Changelog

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
