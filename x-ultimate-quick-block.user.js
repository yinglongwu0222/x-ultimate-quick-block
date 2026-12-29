// ==UserScript==
// @name         X Ultimate Quick Block — Native One-Click Block & Mute Engine
// @name:zh-CN   X 极速原生一键拉黑 — 屏蔽与隐藏快捷引擎
// @name:zh      X 极速原生一键拉黑 — 屏蔽与隐藏快捷引擎
// @namespace    https://github.com/yinglongwu0222/x-ultimate-quick-block
// @version      2.2.0
// @description  Production-grade native quick-block & mute shortcut suite for X (Twitter) with full Dual-Stack support for both the new XDS / Base UI / Relay web rewrite (xweb) and classic rweb: pixel-matched ⊘ button beside the post overflow menu across timelines, profiles, Who to Follow, and hover cards; tri-mode native engine (zero-flicker stealth official pipeline with full client signature & store sync / direct native confirmation dialog / official REST API with automatic fallback); Relay store + React Fiber + passive GraphQL author resolution (unwraps reposts & ignores quoted posts); Following Guard anti-misclick shield, whitelist, serialized pacing queue with HTTP 429 circuit breaker, hover-pause glassmorphism undo toast (Alt+Z), hover hotkey (Shift+B), searchable block ledger with one-click unblock, CSV/JSON backup, cross-tab sync, EN/ZH bilingual UI following X's display language (with system fallback), and 100% pure DOM zero-innerHTML CSP/TrustedTypes safety.
// @description:zh-CN 适用于 X (Twitter) 的生产级原生一键拉黑与隐藏套件，完整支持新版 XDS / Base UI / Relay 架构 (xweb) 与经典架构 (rweb) 双栈运行：在时间线、个人主页、推荐关注与悬停名片旁挂载 1:1 原生 ⊘ 快捷按钮；三模式原生引擎（零闪烁隐形官方通道含完整客户端签名与状态同步 / 直达原生确认弹窗 / 官方 REST API 自动回退）；Relay Store + React Fiber + 被动 GraphQL 作者精准识别（穿透转推、忽略引用）；已关注防误触保护、白名单、串行节流队列与 HTTP 429 熔断冷却、悬停暂停毛玻璃撤销条 (Alt+Z)、悬停快捷键 (Shift+B)、可搜索拉黑历史与一键解除、CSV/JSON 备份、跨标签页同步、优先跟随 X 平台展示语言（回退系统默认）的中英双语界面，以及 100% 纯 DOM 零 innerHTML 的 CSP/TrustedTypes 安全架构。
// @description:zh    适用于 X (Twitter) 的生产级原生一键拉黑与隐藏套件，完整支持新版 XDS / Base UI / Relay 架构 (xweb) 与经典架构 (rweb) 双栈运行：在时间线、个人主页、推荐关注与悬停名片旁挂载 1:1 原生 ⊘ 快捷按钮；三模式原生引擎（零闪烁隐形官方通道含完整客户端签名与状态同步 / 直达原生确认弹窗 / 官方 REST API 自动回退）；Relay Store + React Fiber + 被动 GraphQL 作者精准识别（穿透转推、忽略引用）；已关注防误触保护、白名单、串行节流队列与 HTTP 429 熔断冷却、悬停暂停毛玻璃撤销条 (Alt+Z)、悬停快捷键 (Shift+B)、可搜索拉黑历史与一键解除、CSV/JSON 备份、跨标签页同步、优先跟随 X 平台展示语言（回退系统默认）的中英双语界面，以及 100% 纯 DOM 零 innerHTML 的 CSP/TrustedTypes 安全架构。
// @author       yinglongwu0222
// @license      Non-Commercial Open Source (Personal Use Only; see LICENSE)
// @homepageURL  https://github.com/yinglongwu0222/x-ultimate-quick-block
// @supportURL   https://github.com/yinglongwu0222/x-ultimate-quick-block/issues
// @downloadURL  https://raw.githubusercontent.com/yinglongwu0222/x-ultimate-quick-block/main/x-ultimate-quick-block.user.js
// @updateURL    https://raw.githubusercontent.com/yinglongwu0222/x-ultimate-quick-block/main/x-ultimate-quick-block.user.js
// @match        https://x.com/*
// @match        https://twitter.com/*
// @match        https://mobile.x.com/*
// @match        https://mobile.twitter.com/*
// @icon         https://abs.twimg.com/favicons/twitter.3.ico
// @run-at       document-start
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @grant        GM_addValueChangeListener
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      raw.githubusercontent.com
// ==/UserScript==

(function () {
    'use strict';

    // Top-level window only — avoid injecting inside embedded iframes
    if (window.top !== window.self) return;

    const INSTANCE_FLAG = '__X_ULT_QUICK_BLOCK_V2__';
    if (window[INSTANCE_FLAG]) return;
    window[INSTANCE_FLAG] = true;

    const win = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    const rawFetch = typeof win.fetch === 'function'
        ? win.fetch.bind(win)
        : window.fetch.bind(window);

    /* =========================================================================
     * 0. Global Constants, Defaults, i18n Engine & Pure DOM/SVG Builders
     * ========================================================================= */

    const VERSION = '2.2.0';
    const UPDATE_SCRIPT_URL = 'https://raw.githubusercontent.com/yinglongwu0222/x-ultimate-quick-block/main/x-ultimate-quick-block.user.js';
    const UPDATE_HOMEPAGE_URL = 'https://github.com/yinglongwu0222/x-ultimate-quick-block';
    const STORAGE_MISSING = '__XQB_MISSING_SENTINEL__';
    const TAB_ID = `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

    // Preserve v1 storage keys for seamless zero-loss upgrade
    const KEYS = Object.freeze({
        CONFIG: 'xqb_v1_config',
        HISTORY: 'xqb_v1_history',
        WHITELIST: 'xqb_v1_whitelist',
        STATS: 'xqb_v1_stats',
        DOCK: 'xqb_v1_dock_pos',
    });

    // Public X web client Bearer token (also refreshed passively at runtime from live X traffic)
    const DEFAULT_WEB_BEARER = 'Bearer AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA';

    const VALID_MODES = new Set(['stealth', 'confirm', 'api']);
    const VALID_SECONDARY = new Set(['none', 'mute', 'not_interested']);
    const VALID_PACING = new Set(['instant', 'balanced', 'safe']);
    const VALID_VISIBILITY = new Set(['always', 'hover']);
    const VALID_ICON_STYLE = new Set(['ban', 'userX']);
    const VALID_ICON_TINT = new Set(['rose', 'neutral']);
    const VALID_UI_LANGS = new Set(['auto', 'en', 'zh']);

    const DEFAULT_CONFIG = Object.freeze({
        enabled: true,                  // Master switch
        uiLang: 'auto',                 // 'auto' | 'en' | 'zh' (follows X display language first, fallback OS/browser)
        engineMode: 'stealth',          // 'stealth' (zero-flicker native pipeline) | 'confirm' (stop at native dialog) | 'api' (REST API + fallback)
        mountTweets: true,              // Mount beside overflow menu (...) on timeline, search, and reply posts
        mountProfile: true,             // Mount circular block button beside profile header (...)
        mountUserCells: true,           // Mount on Who to Follow, search people, and follower/following lists
        mountHoverCards: true,          // Mount on profile hover cards
        buttonVisibility: 'always',     // 'always' | 'hover' (reveal on post hover)
        iconStyle: 'ban',               // 'ban' (1:1 X block circle-slash) | 'userX' (user-x icon)
        iconTint: 'rose',               // 'rose' (subtle crimson tint distinct from Grok icon) | 'neutral' (muted gray, crimson on hover)
        secondaryButton: 'none',        // 'none' | 'mute' | 'not_interested'
        rightClickMute: true,           // Right-click ⊘ to trigger native Mute instead of Block
        protectFollowing: true,         // Show confirmation guard before blocking accounts you follow (Shift+Click bypasses)
        pacing: 'balanced',             // Serial pacing between rapid actions: 'instant' | 'balanced' | 'safe'
        cascadeHideSameUser: true,      // Smoothly collapse remaining visible posts from the same user immediately
        suppressNativeToast: true,      // Hide duplicate native X toast while showing enhanced hover-pause undo toast
        enableHotkeys: true,            // Keyboard shortcuts: Shift+B hover-block / Alt+Z undo / Alt+X panel
        showFloatingDock: true,         // Show draggable bottom-left status pill (still accessible via Alt+X or menu when hidden)
        recordSnippet: true,            // Save first 80 chars of post text in local history ledger for later review
    });

    const MAX_HISTORY = 1200;
    const MAX_WHITELIST = 500;
    const MAX_USER_CACHE = 4000;
    const MAX_UNDO_STACK = 25;
    const UNDO_WINDOW_MS = 5200;
    const STEALTH_STEP_TIMEOUT_MS = 1250;
    const STEALTH_HARD_GUARD_MS = 2800;
    const API_TIMEOUT_MS = 7500;
    const RATE_LIMIT_COOLDOWN_MS = 90000;

    // Reserved top-level routes on X (never valid user handles)
    const RESERVED_PATHS = new Set([
        'home', 'explore', 'notifications', 'messages', 'i', 'search', 'settings',
        'compose', 'hashtag', 'tos', 'privacy', 'login', 'logout', 'signup',
        'account', 'jobs', 'lists', 'bookmarks', 'communities', 'premium',
        'verified-choose', 'grok', 'who_to_follow', 'intent', 'share', 'download',
        'about', 'help', 'rules', 'status', 'spaces', 'live', 'articles', 'chat',
        'calls', 'money', 'creator-subscriptions', 'oauth', 'oauth2',
    ]);

    // Global multi-locale menu & dialog matchers (complemented by language-agnostic xweb data-icon hooks)
    const BLOCK_MENU_TEXT_RE = /(?:^|[\s@])(?:block|blockieren|bloquer|bloquear|blocca|blokkeer|zablokuj|engelle|заблокировать|заблокувати|blokir|chặn)(?=[\s?!.。,]|$)|屏蔽|封鎖|封锁|ブロック|차단|حظر|บล็อก/i;
    const UNBLOCK_MENU_TEXT_RE = /(?:unblock|nicht mehr blockieren|débloquer|desbloquear|sblocca|deblokkeer|odblokuj|engelini kaldır|разблокировать|розблокувати|buka blokir|bỏ chặn)|取消屏蔽|解除屏蔽|解除封鎖|解除封锁|ブロックを解除|차단 해제|إلغاء الحظر|เลิกบล็อก/i;
    const MUTE_MENU_TEXT_RE = /^(?:(?:mute|stummschalten|masquer|silenciar(?:\s+a)?|silenzia|demp|wycisz|sessize al|игнорировать|заглушити|bisukan|tắt tiếng|隐藏|隱藏|静音|靜音|ミュート|뮤트|كتم|ปิดเสียง)(?:\s+@|\s*$)|@[A-Za-z0-9_]{1,20}\s*(?:さんをミュート|님\s*뮤트|stummschalten|sessize al))/i;
    const MUTE_CONVERSATION_RE = /conversation|对话|對話|会話|대화|unterhaltung|conversación|conversa|rozmow|sohbet|бесед|розмов|percakapan|cuộc trò chuyện|\breply\b|\breplies\b|回复|回覆|返信|답글/i;
    const UNMUTE_MENU_TEXT_RE = /(?:unmute|laut schalten|ne plus masquer|dejar de silenciar|riattiva|dempen opheffen|wyłącz wyciszenie|sesini aç|buka bisu|bỏ tắt tiếng)|取消隐藏|取消隱藏|取消静音|取消靜音|ミュートを解除|뮤트 해제|إلغاء الكتم|เลิกปิดเสียง/i;
    const PROFILE_BLOCKED_BTN_RE = /(?<![\p{L}\p{N}_])(?:blocked|unblock|blockiert|bloqué|bloqueado|bloccato|geblokkeerd|zablokowano|engellendi|заблокирован|diblokir|đã chặn)(?![\p{L}\p{N}_])|已屏蔽|已封鎖|已封锁|取消屏蔽|解除屏蔽|解除封鎖|解除封锁|ブロック中|ブロックを解除|차단됨|차단 해제|محظور|ถูกบล็อก/iu;
    const FOLLOWING_BTN_TEXT_RE = /^(?:following|unfollow|正在关注|正在跟隨|正在关注中|フォロー中|팔로잉|folge ich|abonné|siguiendo|seguindo|stai seguendo|volgend|obserwujesz|takip ediliyor|вы читаете|ви читаєте|mengikuti|đang theo dõi|متابَع|กำลังติดตาม)$/i;
    const NOT_INTERESTED_MENU_TEXT_RE = /(?:not interested in this|interessiert mich nicht|ne m['’]intéresse pas|no me interesa este|não tenho interesse|non mi interessa|niet geïnteresseerd|nie interesuje mnie|ilgilenmiyorum|не интересует|не цікавить|tidak tertarik|không quan tâm)|对此帖子不感兴趣|對此貼文不感興趣|对这条推文不感兴趣|このポストに興味がない|이 게시물에 관심 없음|غير مهتم|ไม่สนใจ/i;
    const UNDO_TOAST_BTN_RE = /^(?:undo|rückgängig|annuler|deshacer|desfazer|annulla|ongedaan maken|cofnij|geri al|отменить|скасувати|urungkan|hoàn tác|撤销|撤消|復原|复原|取消|元に戻す|실행 취소|تراجع|เลิกทำ)$/i;
    const DANGEROUS_DIALOG_RE = /(?:\bdelete\b|log out|sign out|\bunblock\b|\breport\b|\bsupprimer\b|\blöschen\b|\beliminar\b)|删除|刪除|退出登录|登出|取消屏蔽|解除屏蔽|举报|舉報|削除|ログアウト|삭제|로그아웃/i;

    const XWEB_FOCUSED_TWEET_SELECTOR = ':is([data-navigation-stop][tabindex="-1"], [data-cpft-focused-tweet]):has(> article)';
    const XWEB_QUOTE_FRAME_SELECTOR = '[data-slot="embedded-tweet-frame"]';
    const XWEB_MORE_ICON_SELECTOR = '[data-icon="icon-more-dots-hor"], use[href="#icon-more-dots-hor"]';
    const XWEB_BLOCK_ICON_SELECTOR = '[data-icon="icon-block"], use[href="#icon-block"]';
    const XWEB_MUTE_ICON_SELECTOR = '[data-icon*="mute" i], use[href*="mute" i], [data-icon*="volume-off" i], use[href*="volume-off" i], [data-icon*="speaker-off" i], use[href*="speaker-off" i]';
    const XWEB_CONFIRM_BTN_SELECTOR = '[data-base-ui-portal] [role="dialog"][data-slot="xds-modal-surface"] [data-slot="xds-modal-footer-actions"] > button[data-slot="xds-button"].bg-btn-destructive';

    function safeQueryAll(scope, selector) {
        if (!scope || typeof scope.querySelectorAll !== 'function') return [];
        try { return Array.from(scope.querySelectorAll(selector)); } catch (_) { return []; }
    }

    function safeQuery(scope, selector) {
        if (!scope || typeof scope.querySelector !== 'function') return null;
        try { return scope.querySelector(selector); } catch (_) { return null; }
    }

    function hasSvgIconRef(container, selector, exactFragment = '') {
        if (!container) return false;
        if (safeQuery(container, selector)) return true;
        if (exactFragment) {
            for (const useEl of container.querySelectorAll('use')) {
                const ref = useEl.getAttribute('href') || useEl.getAttribute('xlink:href') || '';
                if (ref === exactFragment) return true;
            }
        }
        return false;
    }

    function normalizeActionWord(text) {
        return String(text || '').toLowerCase().replace(/[\p{P}\p{Cf}\s]/gu, '');
    }

    /* -------------------------------------------------------------------------
     * Internationalization Dictionary (EN/ZH Bilingual)
     * ------------------------------------------------------------------------- */

    const I18N = Object.freeze({
        en: {
            appName: 'X Ultimate Quick Block',
            appSub: 'v{ver} · Dual-Stack Native Suite',
            dockIdle: 'X Quick Block',
            dockPaused: 'Quick Block · Off',
            dockCooling: 'Cooldown {s}s',
            dockBusy: 'Blocking ({n})',
            dockToday: 'Blocked · {n} today',
            dockTooltip: 'Open Control Panel (Alt+X) · Drag to reposition',
            tabEngine: 'Engine',
            tabHistory: 'Ledger',
            tabShield: 'Shield',
            undo: 'Undo',
            undoTip: 'Undo last block (Alt+Z)',
            undoCountTip: 'Undo last block ({n}) [Alt+Z]',
            closeTip: 'Close panel (Esc)',
            justNow: 'Just now',
            minsAgo: '{n}m ago',
            hoursAgo: '{n}h ago',
            verbBlock: 'block',
            verbMute: 'mute',
            verbNotInterested: 'not interested',
            verbBlockCap: 'Block',
            verbMuteCap: 'Mute',
            verbBlocked: 'Blocked',
            verbMuted: 'Muted',
            verbUnblocked: 'Unblocked',
            verbUnmuted: 'Unmuted',
            tipBlockGeneric: 'One-click native block',
            tipModeConfirm: 'Open native confirm dialog for',
            tipModeInstant: 'One-click native block',
            tipFollowTag: ' [Following · Guard Active]',
            tipRightMute: '\nRight-click: Native Mute · Shift+Click: Bypass Guard',
            tipHotkeys: '\nHotkeys: Hover + Shift+B · Alt+Z Undo',
            tipMuteBtn: 'One-click native Mute',
            tipNotInterestedBtn: 'One-click native Not Interested',
            tipProfileBtn: 'One-click native block @{h}',
            tipRightMuteInline: ' (Right-click: Mute)',
            lblBlockUser: 'Block @{h}',
            lblMuteUser: 'Mute user',
            lblNotInterested: 'Not interested in this post',
            errUnauth: 'X session token (ct0) not found — please sign in',
            errRateLimit: 'X rate limit (429) hit — cooling down automatically',
            errTimeout: 'Request timed out',
            errNetwork: 'Network error',
            errNoTrigger: 'Native menu trigger not found',
            errMenuTimeout: 'Native menu did not open in time',
            errNoNotInterested: 'Not Interested is unavailable on this post',
            errAlreadyMuted: '@{h} is already muted',
            errNoMuteOption: 'Mute option not found in native menu',
            errAlreadyBlocked: '@{h} is already blocked',
            errHandleMismatch: 'Safety abort: menu target @{actual} != @{expected}',
            errNoBlockOption: 'Native block option unavailable here',
            errConfirmTimeout: 'Native confirmation dialog did not appear',
            errDialogSafety: 'Dialog safety verification failed — aborted',
            errServerReject: 'X server rejected request (HTTP {s})',
            errUnknown: 'Unexpected error',
            errNoAuthor: 'Could not identify post author — please retry',
            errSelfBlock: 'Safety guard: cannot block your own account',
            errWhitelisted: 'Whitelist shield: @{h} is protected',
            errCooldown: 'Rate-limit cooldown active ({s}s remaining)',
            msgAlreadyUndone: '@{h} was already undone',
            msgUndoing: 'Reverting {verb} for {label} via X native...',
            msgUndoNativeOk: '↺ Reverted via X native undo · {label}',
            msgUndoApiOk: '↺ {verbDone} via official X API · {label}',
            msgUndoFail: 'Auto-undo failed ({msg})',
            msgNoUndo: 'No recent actions available to undo',
            msgActionFailed: '{verb} skipped: {msg}',
            msgNotInterestedOk: '✓ Submitted native "Not interested in this post"',
            msgActionOk: '✓ {verbDone} {label} via {ch}{extra}',
            msgCascadeExtra: ' ({n} posts cleared)',
            msgRateLimitHit: '⚠ X returned HTTP 429 — entered automatic safety cooldown',
            chStealth: 'native pipeline',
            chApi: 'native API',
            tagStealth: 'Native',
            tagApi: 'API',
            tagConfirm: 'Confirm',
            tagBlocked: 'Blocked',
            tagMuted: 'Muted',
            tagUndone: 'Undone',
            btnOpenProfileUnblock: 'Open profile',
            btnOpenProfile: 'Profile',
            btnUnblock: 'Unblock',
            btnUnmute: 'Unmute',
            guardTitle: 'Following Protection Guard',
            guardSub: 'You are currently following {name} (@{h})',
            guardDesc: 'Confirm native {verb} on @{h}? Hold Shift while clicking to bypass this guard, or add them to your whitelist.',
            guardWhitelist: 'Add to Whitelist',
            guardCancel: 'Cancel (Esc)',
            guardConfirm: 'Confirm {verb}',
            secEngine: 'Native Execution Pipeline',
            secAppearance: 'Button Style & Visibility',
            secSurfaces: 'Target Surfaces',
            secSafety: 'Pacing & Safety Controls',
            secLanguage: 'Interface Language',
            secWhitelist: 'Protected Whitelist',
            secUiOpts: 'Interface & Ledger Options',
            secBackup: 'Backup & Diagnostics',
            swMasterTitle: 'Enable X Quick Block',
            swMasterSub: 'Mount native shortcut buttons across X',
            modeStealthName: 'Stealth Native',
            modeStealthSub: 'Zero-flicker official flow (Recommended)',
            modeConfirmName: 'Confirm Dialog',
            modeConfirmSub: 'Jump straight to red X prompt',
            modeApiName: 'Direct API',
            modeApiSub: 'REST endpoint + native fallback',
            visAlways: 'Always visible (subtle)',
            visHover: 'Show on post hover only',
            iconBan: '⊘ Native Block Ring',
            iconUserX: 'User-X Icon',
            tintRose: 'Soft Crimson (distinct from Grok)',
            tintNeutral: 'Neutral Gray (red on hover)',
            secNone: 'Single ⊘',
            secMute: 'Dual + Mute',
            secNotInt: 'Dual + Dislike',
            swTweetsTitle: 'Timelines, Search & Replies',
            swTweetsSub: 'Inject beside the top-right overflow (…) button',
            swProfileTitle: 'Profile Header',
            swProfileSub: 'Add circular ⊘ button beside profile (…) menu',
            swUserCellsTitle: 'Who to Follow & User Lists',
            swUserCellsSub: 'One-click cleanup in sidebars, followers & search',
            swHoverCardsTitle: 'Profile Hover Cards',
            swHoverCardsSub: 'Add ⊘ shortcut inside hover profile previews',
            paceInstant: 'Fast (40ms)',
            paceBalanced: 'Balanced (260ms)',
            paceSafe: 'Safe (650ms)',
            swProtectFollowTitle: 'Following anti-misclick guard',
            swProtectFollowSub: 'Ask before blocking followed users (Shift+Click skips)',
            swRightMuteTitle: 'Right-click ⊘ to Native Mute',
            swRightMuteSub: 'Mute without blocking; left-click remains Block',
            swCascadeTitle: 'Cascade-hide same user on screen',
            swCascadeSub: 'Collapse all other loaded posts by blocked user',
            swSuppressToastTitle: 'Replace duplicate X native toast',
            swSuppressToastSub: 'Show hover-pause toast with instant undo instead',
            swHotkeysTitle: 'Keyboard shortcuts',
            swHotkeysSub: 'Hover + Shift+B to block · Alt+Z undo · Alt+X panel',
            kbdHover: 'Hover block',
            kbdUndo: 'Undo',
            kbdPanel: 'Panel',
            kbdAltClick: 'Alt+Click',
            kbdConfirm: 'Confirm box',
            statToday: 'Today',
            statTotal: 'Total',
            statNative: 'Native',
            statUndos: 'Undone',
            phSearchHist: 'Search @handle, display name, or post snippet...',
            tipExportCsv: 'Export block ledger as CSV',
            tipClearHist: 'Clear local ledger (does not unblock users on X)',
            emptyHistNone: 'No records yet — click ⊘ beside any post to native-block in one click.',
            emptyHistSearch: 'No matching entries found.',
            histTruncated: 'Showing latest {n} of {total} entries — use search to filter.',
            phWhitelist: 'Enter @username (comma or space separated)',
            btnAdd: 'Add',
            emptyWhitelist: 'No whitelisted handles yet (whitelisted users never show ⊘).',
            chipRemoveTip: 'Click to remove from whitelist',
            swShowDockTitle: 'Show floating status pill',
            swShowDockSub: 'Hide for zero chrome; press Alt+X or menu anytime',
            swSnippetTitle: 'Save post snippet in ledger',
            swSnippetSub: 'Store first 80 chars of the post for future review',
            btnExportJson: 'Export JSON',
            btnImportJson: 'Import JSON',
            btnResetDock: 'Reset Pill Pos',
            btnRescan: 'Rescan & Check',
            diagSiteStack: 'X Frontend Engine',
            diagIdentity: 'Signed-in Account',
            diagDetecting: 'Detecting...',
            diagCsrf: 'Session Token (ct0)',
            diagCsrfOk: 'Active (OAuth2Session)',
            diagCsrfMissing: 'Signed out / missing ct0',
            diagCache: 'Passive User Cache',
            diagCacheVal: '{n} users',
            diagTheme: 'Detected X Theme',
            diagStackXweb: 'XWEB (New XDS / Base UI)',
            diagStackRweb: 'RWEB (Classic)',
            diagStackAuto: 'Auto-detecting',
            diagThemeDark: 'Lights Out (Dark)',
            diagThemeDim: 'Dim',
            diagThemeLight: 'Light',
            diagCooldown: 'Rate-Limit Health',
            diagCoolingVal: 'Cooling ({s}s)',
            diagHealthy: 'Healthy',
            unknownUser: 'Unknown',
            avatarAlt: 'Avatar',
            toastWlAdded: '✓ Added {n} handle(s) to whitelist',
            toastWlInvalid: 'Enter a valid X handle (e.g. @jack)',
            toastJsonExported: '✓ Exported full config & ledger backup JSON',
            toastCsvEmpty: 'No history records to export',
            toastCsvExported: '✓ Exported {n} records to CSV',
            toastImportOk: '✓ Backup imported ({h} records / {w} whitelisted)',
            toastImportErr: 'Import failed: invalid JSON backup format',
            toastHistCleared: 'Cleared local block history ledger',
            toastDockReset: 'Reset floating pill to bottom-left',
            toastRescanned: '✓ Refreshed diagnostics & rescanned page',
            toastModeSwitched: 'Engine mode set to: {mode}',
            menuOpenPanel: '⚙️ Open Control Panel (Alt+X)',
            menuUndo: '↺ Undo Last Block (Alt+Z)',
            menuCycleMode: '🔄 Cycle Engine Mode (Stealth / Confirm / API)',
            menuResetDock: '📍 Reset / Show Floating Pill',
            menuCheckUpdates: '🔄 Check for Updates',
            updateChecking: 'Checking GitHub for updates...',
            updateUpToDate: 'Already up to date (v{ver})',
            updateAvailable: 'New version v{latest} available (current v{current})',
            updateActionNow: 'Update Now',
            updateActionGitHub: 'GitHub',
            updateFailed: 'Update check failed (network error or timeout)',
            updateUnsupported: 'Userscript manager does not support online update checks',
            langAuto: 'Auto (X)',
        },
        zh: {
            appName: 'X 极速原生一键拉黑',
            appSub: 'v{ver} · 新旧双架构原生引擎',
            dockIdle: 'X 极速拉黑',
            dockPaused: 'X 快黑 · 已暂停',
            dockCooling: '风控冷却 {s}s',
            dockBusy: '原生处理中 ({n})',
            dockToday: 'X 快黑 · 今日 {n}',
            dockTooltip: '点击打开控制面板 (Alt+X) · 拖拽可自由移动',
            tabEngine: '引擎',
            tabHistory: '历史',
            tabShield: '护盾',
            undo: '撤销',
            undoTip: '撤销最近一次屏蔽 (Alt+Z)',
            undoCountTip: '撤销最近一次屏蔽 ({n}) [Alt+Z]',
            closeTip: '关闭面板 (Esc)',
            justNow: '刚刚',
            minsAgo: '{n} 分钟前',
            hoursAgo: '{n} 小时前',
            verbBlock: '屏蔽',
            verbMute: '隐藏',
            verbNotInterested: '不感兴趣',
            verbBlockCap: '屏蔽',
            verbMuteCap: '隐藏',
            verbBlocked: '屏蔽',
            verbMuted: '隐藏',
            verbUnblocked: '解除屏蔽',
            verbUnmuted: '取消隐藏',
            tipBlockGeneric: '一键原生屏蔽该用户',
            tipModeConfirm: '直达原生确认弹窗',
            tipModeInstant: '一键原生屏蔽',
            tipFollowTag: ' [已关注 · 防误触保护]',
            tipRightMute: '\n右键：一键原生隐藏(静音) · Shift+点击：跳过确认',
            tipHotkeys: '\n快捷键：悬停按 Shift+B · Alt+Z 撤销',
            tipMuteBtn: '一键原生隐藏此用户 (Mute)',
            tipNotInterestedBtn: '一键原生：对此帖子不感兴趣',
            tipProfileBtn: '一键原生屏蔽 @{h}',
            tipRightMuteInline: '（右键隐藏）',
            lblBlockUser: '屏蔽 @{h}',
            lblMuteUser: '隐藏此用户',
            lblNotInterested: '对此帖子不感兴趣',
            errUnauth: '未检测到 X 登录凭证 (ct0)',
            errRateLimit: '触发 X 频率限制 (429)，已自动冷却',
            errTimeout: '请求超时',
            errNetwork: '网络异常',
            errNoTrigger: '未找到原生菜单入口',
            errMenuTimeout: '原生菜单未响应',
            errNoNotInterested: '该帖子不支持「不感兴趣」选项',
            errAlreadyMuted: '@{h} 已处于隐藏状态',
            errNoMuteOption: '原生菜单中未找到隐藏选项',
            errAlreadyBlocked: '@{h} 已经被屏蔽',
            errHandleMismatch: '防误杀拦截：菜单目标 @{actual} 与预期 @{expected} 不一致',
            errNoBlockOption: '该条目无原生屏蔽选项',
            errConfirmTimeout: '原生确认对话框未弹出',
            errDialogSafety: '弹窗内容安全核验未通过，已中止',
            errServerReject: 'X 服务器返回异常 (HTTP {s})',
            errUnknown: '执行异常',
            errNoAuthor: '未能识别该条目作者信息，请稍后重试',
            errSelfBlock: '防误触保护：无法屏蔽当前登录账号自身',
            errWhitelisted: '白名单保护：@{h} 已在免误触白名单中',
            errCooldown: '风控冷却中，请等待 {s} 秒',
            msgAlreadyUndone: '@{h} 已经撤销过',
            msgUndoing: '正在向 X 原生撤回对 {label} 的{verb}...',
            msgUndoNativeOk: '↺ 已触发 X 原生撤销 · {label}',
            msgUndoApiOk: '↺ 已通过 X 官方接口{verbDone} · {label}',
            msgUndoFail: '自动撤销失败 ({msg})',
            msgNoUndo: '暂无可撤销的屏蔽记录',
            msgActionFailed: '{verb}未执行：{msg}',
            msgNotInterestedOk: '✓ 已走 X 原生「对此帖子不感兴趣」',
            msgActionOk: '✓ 已通过{ch}{verbDone} {label}{extra}',
            msgCascadeExtra: '（同屏清理 {n} 条）',
            msgRateLimitHit: '⚠ X 返回频率限制 (429)，已自动进入安全冷却',
            chStealth: '原生渠道',
            chApi: '原生API',
            tagStealth: '隐形原生',
            tagApi: '原生API',
            tagConfirm: '确认框',
            tagBlocked: '屏蔽',
            tagMuted: '隐藏',
            tagUndone: '已撤销',
            btnOpenProfileUnblock: '打开主页解除',
            btnOpenProfile: '主页',
            btnUnblock: '解除拉黑',
            btnUnmute: '取消隐藏',
            guardTitle: '已关注账号防误触保护',
            guardSub: '你正在关注 {name} (@{h})',
            guardDesc: '确认要通过 X 原生渠道{verb} @{h} 吗？按住 Shift 点击可跳过此提示，或将其加入白名单。',
            guardWhitelist: '加入白名单',
            guardCancel: '取消 (Esc)',
            guardConfirm: '确认{verb}',
            secEngine: '原生执行通道',
            secAppearance: '快捷按钮形态',
            secSurfaces: '挂载覆盖场景',
            secSafety: '手感与安全节流',
            secLanguage: '界面语言',
            secWhitelist: '永不误触白名单',
            secUiOpts: '界面与记录选项',
            secBackup: '数据备份与诊断',
            swMasterTitle: '启用 X 原生一键拉黑',
            swMasterSub: '帖子与用户旁挂载 1:1 原生快捷按钮',
            modeStealthName: '隐形原生',
            modeStealthSub: '零闪烁走官方签名 (推荐)',
            modeConfirmName: '直达确认框',
            modeConfirmSub: '展开至官方红色弹窗',
            modeApiName: 'API 极速',
            modeApiSub: '直连接口 · 失败回退',
            visAlways: '常驻淡显（即看即点）',
            visHover: '仅悬停帖子显示',
            iconBan: '⊘ 原生禁止圆环',
            iconUserX: '用户× 拉黑图标',
            tintRose: '柔和微红（区别 Grok）',
            tintNeutral: '原生中性灰（悬停变红）',
            secNone: '单按钮 ⊘',
            secMute: '双按钮 +隐藏',
            secNotInt: '双按钮 +不感兴趣',
            swTweetsTitle: '时间线 / 推荐 / 搜索 / 回复帖子',
            swTweetsSub: '挂载在帖子右上角 ··· 左侧',
            swProfileTitle: '用户个人主页头部',
            swProfileSub: '在主页 ··· 按钮左侧增加独立 ⊘ 圆形按钮',
            swUserCellsTitle: '右侧「推荐关注」与用户列表',
            swUserCellsSub: '一键清理推广/机器人推荐账号',
            swHoverCardsTitle: '悬停用户名片 (HoverCard)',
            swHoverCardsSub: '鼠标停在用户名片时直接提供 ⊘ 按钮',
            paceInstant: '极速 (40ms)',
            paceBalanced: '稳健 (260ms)',
            paceSafe: '防风控 (650ms)',
            swProtectFollowTitle: '已关注账号防误触保护',
            swProtectFollowSub: '点击已关注用户前弹出确认（Shift+点跳过）',
            swRightMuteTitle: '右键 ⊘ 快速原生隐藏 (Mute)',
            swRightMuteSub: '不拉黑但静音该账号，左键依然为屏蔽',
            swCascadeTitle: '同屏级联清理该用户其余帖子',
            swCascadeSub: '拉黑后立即平滑隐去当前页其余同作者帖子',
            swSuppressToastTitle: '隐藏 X 重复原生提示条',
            swSuppressToastSub: '统一使用脚本可悬停暂停撤销的毛玻璃 Toast',
            swHotkeysTitle: '全局键盘流快捷键',
            swHotkeysSub: '悬停帖子按 Shift+B 即杀 · Alt+Z 撤销',
            kbdHover: '悬停拉黑',
            kbdUndo: '真撤销',
            kbdPanel: '面板',
            kbdAltClick: 'Alt+点',
            kbdConfirm: '确认框',
            statToday: '今日屏蔽',
            statTotal: '累计屏蔽',
            statNative: '原生渠道',
            statUndos: '已撤销',
            phSearchHist: '搜索 @handle、昵称或推文摘要...',
            tipExportCsv: '导出拉黑历史为 CSV 表格',
            tipClearHist: '清空本地历史记录（不会解除 X 上的拉黑）',
            emptyHistNone: '暂无拉黑记录 · 点击任意帖子右上角 ⊘ 即可一键原生拉黑',
            emptyHistSearch: '未搜索到匹配的历史记录',
            histTruncated: '仅展示最近 {n} 条（共 {total} 条），请输入关键词精确筛选',
            phWhitelist: '输入 @username（支持逗号/空格批量添加）',
            btnAdd: '添加',
            emptyWhitelist: '暂无白名单账号（加入白名单后该用户帖子不显示 ⊘ 按钮）',
            chipRemoveTip: '点击从白名单移除',
            swShowDockTitle: '显示左下角悬浮胶囊',
            swShowDockSub: '关闭后界面零悬浮物，可按 Alt+X 或油猴菜单打开',
            swSnippetTitle: '历史记录附带推文摘要',
            swSnippetSub: '记录屏蔽当时的推文前 80 字，便于日后溯源',
            btnExportJson: '导出 JSON',
            btnImportJson: '导入 JSON',
            btnResetDock: '重置胶囊位置',
            btnRescan: '刷新自检重扫',
            diagSiteStack: 'X 前端架构',
            diagIdentity: '当前登录身份',
            diagDetecting: '探测中...',
            diagCsrf: '原生认证态 (ct0)',
            diagCsrfOk: '正常 (OAuth2Session)',
            diagCsrfMissing: '未登录 / 无 ct0',
            diagCache: '活体用户缓存池',
            diagCacheVal: '{n} 位用户',
            diagTheme: '自适应页面主题',
            diagStackXweb: 'XWEB（新版 XDS / Base UI）',
            diagStackRweb: 'RWEB（经典版）',
            diagStackAuto: '自动探测',
            diagThemeDark: '深黑 (Lights Out)',
            diagThemeDim: '暗蓝 (Dim)',
            diagThemeLight: '浅色 (Light)',
            diagCooldown: '防风控冷却状态',
            diagCoolingVal: '冷却中 ({s}s)',
            diagHealthy: '健康畅通',
            unknownUser: '未知用户',
            avatarAlt: '头像',
            toastWlAdded: '✓ 已添加 {n} 个账号至防误触白名单',
            toastWlInvalid: '请输入有效的 X 用户名（如 @jack）',
            toastJsonExported: '✓ 已导出完整配置与拉黑历史 JSON',
            toastCsvEmpty: '暂无可导出的拉黑记录',
            toastCsvExported: '✓ 已导出 {n} 条记录 CSV',
            toastImportOk: '✓ 导入成功（历史 {h} / 白名单 {w}）',
            toastImportErr: '导入失败：JSON 备份文件格式无效',
            toastHistCleared: '已清空本地拉黑历史记录',
            toastDockReset: '已重置悬浮胶囊到左下角',
            toastRescanned: '✓ 已刷新自检状态并重扫当前页面',
            toastModeSwitched: '已切换为：{mode}',
            menuOpenPanel: '⚙️ 打开控制面板 (Alt+X)',
            menuUndo: '↺ 撤销最近一次拉黑 (Alt+Z)',
            menuCycleMode: '🔄 切换引擎模式（隐形原生 / 确认框 / API）',
            menuResetDock: '📍 重置/显示悬浮胶囊',
            menuCheckUpdates: '🔄 检查更新',
            updateChecking: '正在检查 GitHub 最新版本…',
            updateUpToDate: '当前已是最新版本（v{ver}）',
            updateAvailable: '发现新版本 v{latest}（当前 v{current}）',
            updateActionNow: '立即更新',
            updateActionGitHub: '打开 GitHub',
            updateFailed: '检查更新失败（网络异常或超时）',
            updateUnsupported: '当前脚本管理器不支持在线检查更新',
            langAuto: '跟随 X 页面',
        },
    });

    function detectPlatformLocale() {
        try {
            const root = document.documentElement;
            const raw = root?.dataset?.appLanguage || root?.getAttribute?.('lang') || root?.lang || '';
            const tag = String(raw || '').trim().toLowerCase();
            if (tag) return tag.startsWith('zh') ? 'zh' : 'en';
        } catch (_) {}
        return '';
    }

    function detectSystemLocale() {
        const candidates = Array.isArray(navigator.languages) && navigator.languages.length
            ? navigator.languages
            : [navigator.language || navigator.userLanguage || ''];
        for (const raw of candidates) {
            const tag = String(raw || '').trim().toLowerCase();
            if (!tag) continue;
            return tag.startsWith('zh') ? 'zh' : 'en';
        }
        return 'en';
    }

    function resolveUiLocale() {
        const pref = config?.uiLang;
        if (pref === 'en' || pref === 'zh') return pref;
        return detectPlatformLocale() || detectSystemLocale();
    }

    function t(key, vars = null) {
        const loc = resolveUiLocale();
        const dict = I18N[loc] || I18N.en;
        let out = Object.prototype.hasOwnProperty.call(dict, key)
            ? dict[key]
            : (Object.prototype.hasOwnProperty.call(I18N.en, key) ? I18N.en[key] : key);
        if (vars && typeof vars === 'object') {
            for (const [k, v] of Object.entries(vars)) {
                out = out.replaceAll(`{${k}}`, String(v));
            }
        }
        return out;
    }

    const SVG_NS = 'http://www.w3.org/2000/svg';

    // Crisp vector icon set (blockNative mirrors X's official block glyph 1:1)
    const ICONS = Object.freeze({
        blockNative: [
            { tag: 'circle', cx: 12, cy: 12, r: 9.2 },
            { tag: 'line', x1: 5.5, y1: 18.5, x2: 18.5, y2: 5.5 },
        ],
        userBlock: [
            'M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2',
            { tag: 'circle', cx: 8.5, cy: 7, r: 4 },
            'M17 8l5 5',
            'M22 8l-5 5',
        ],
        muteNative: [
            'M11 5L6 9H2v6h4l5 4V5z',
            'M22 9l-6 6',
            'M16 9l6 6',
        ],
        notInterestedNative: [
            { tag: 'circle', cx: 12, cy: 12, r: 9.2 },
            { tag: 'circle', cx: 9, cy: 9.8, r: 0.9, fill: 'currentColor', stroke: 'none' },
            { tag: 'circle', cx: 15, cy: 9.8, r: 0.9, fill: 'currentColor', stroke: 'none' },
            'M8.5 16.2c.9-1.4 2.1-2.1 3.5-2.1s2.6.7 3.5 2.1',
        ],
        shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
        shieldCheck: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', 'M9 12l2 2 4-4'],
        rotateCcw: ['M1 4v6h6', 'M3.51 15a9 9 0 1 0 2.13-9.36L1 10'],
        x: ['M18 6L6 18', 'M6 6l12 12'],
        check: ['M20 6L9 17l-5-5'],
        search: [{ tag: 'circle', cx: 11, cy: 11, r: 8 }, 'M21 21l-4.35-4.35'],
        sliders: ['M4 21v-7', 'M4 10V3', 'M12 21v-9', 'M12 8V3', 'M20 21v-5', 'M20 12V3', 'M1 14h6', 'M9 8h6', 'M17 16h6'],
        history: ['M3 12a9 9 0 1 0 3-6.7L3 8', 'M3 3v5h5', 'M12 7v5l3 2'],
        download: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'],
        upload: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M17 8l-5-5-5 5', 'M12 3v12'],
        trash: ['M3 6h18', 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'],
        externalLink: ['M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6', 'M15 3h6v6', 'M10 14L21 3'],
        plus: ['M12 5v14', 'M5 12h14'],
        activity: ['M22 12h-4l-3 9L9 3l-3 9H2'],
        spinner: ['M21 12a9 9 0 1 1-6.219-8.56'],
    });

    function svgIcon(name, size = 18, strokeWidth = 1.95, extraClass = '') {
        const specs = ICONS[name] || ICONS.blockNative;
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('width', String(size));
        svg.setAttribute('height', String(size));
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', String(strokeWidth));
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');
        svg.style.flexShrink = '0';
        if (extraClass) svg.setAttribute('class', extraClass);
        for (const spec of specs) {
            if (typeof spec === 'string') {
                const p = document.createElementNS(SVG_NS, 'path');
                p.setAttribute('d', spec);
                svg.appendChild(p);
            } else if (spec && spec.tag) {
                const node = document.createElementNS(SVG_NS, spec.tag);
                for (const [ak, av] of Object.entries(spec)) {
                    if (ak !== 'tag') node.setAttribute(ak, String(av));
                }
                svg.appendChild(node);
            }
        }
        return svg;
    }

    // 100% Trusted Types & CSP safe pure DOM builder (zero HTML string injection)
    function el(tag, props = {}, children = []) {
        const node = document.createElement(tag);
        if (props && typeof props === 'object') {
            for (const [k, v] of Object.entries(props)) {
                if (v === null || v === undefined || v === false) continue;
                if (k === 'className') node.className = String(v);
                else if (k === 'textContent') node.textContent = String(v);
                else if (k === 'value') node.value = String(v);
                else if (k === 'checked') node.checked = Boolean(v);
                else if (k === 'disabled') node.disabled = Boolean(v);
                else if (k === 'style') {
                    if (typeof v === 'object') Object.assign(node.style, v);
                    else node.setAttribute('style', String(v));
                } else if (k === 'dataset' && typeof v === 'object') {
                    for (const [dk, dv] of Object.entries(v)) {
                        if (dv !== undefined && dv !== null) node.dataset[dk] = String(dv);
                    }
                } else if (k.startsWith('on') && typeof v === 'function') {
                    node.addEventListener(k.slice(2).toLowerCase(), v);
                } else {
                    node.setAttribute(k, v === true ? '' : String(v));
                }
            }
        }
        const list = Array.isArray(children) ? children : [children];
        for (const c of list) {
            if (c === null || c === undefined || c === false) continue;
            if (typeof c === 'string' || typeof c === 'number') {
                node.appendChild(document.createTextNode(String(c)));
            } else if (c instanceof Node) {
                node.appendChild(c);
            }
        }
        return node;
    }

    function clearNode(node) {
        while (node && node.firstChild) node.removeChild(node.firstChild);
    }

    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    function getCookie(name) {
        const prefix = `${name}=`;
        const parts = document.cookie ? document.cookie.split(';') : [];
        for (let p of parts) {
            p = p.trim();
            if (p.startsWith(prefix)) return p.slice(prefix.length);
        }
        return '';
    }

    function normalizeHandle(raw) {
        if (!raw) return '';
        const cleaned = String(raw).trim().replace(/^[@/]+/, '').split(/[/?#\s]/)[0];
        if (!/^[A-Za-z0-9_]{1,20}$/.test(cleaned)) return '';
        if (RESERVED_PATHS.has(cleaned.toLowerCase())) return '';
        return cleaned;
    }

    function handleKey(raw) {
        const h = normalizeHandle(raw);
        return h ? h.toLowerCase() : '';
    }

    function getTodayKey() {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function formatRelativeTime(ts) {
        const diff = Math.max(0, Date.now() - Number(ts || 0));
        if (diff < 60000) return t('justNow');
        if (diff < 3600000) return t('minsAgo', { n: Math.floor(diff / 60000) });
        if (diff < 86400000) return t('hoursAgo', { n: Math.floor(diff / 3600000) });
        const d = new Date(ts);
        return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }

    function getPacingDelayMs() {
        if (config.pacing === 'instant') return 40 + Math.floor(Math.random() * 40);
        if (config.pacing === 'safe') return 580 + Math.floor(Math.random() * 240);
        return 210 + Math.floor(Math.random() * 140);
    }

    /* =========================================================================
     * 1. Persistent Storage, Config Validation, Ledger & Cross-Tab Sync
     * ========================================================================= */

    function gmGet(key, fallback) {
        try {
            const v = GM_getValue(key, STORAGE_MISSING);
            return v === STORAGE_MISSING || v === undefined || v === null ? fallback : v;
        } catch (_) {
            return fallback;
        }
    }

    function gmSet(key, val) {
        try {
            GM_setValue(key, val);
        } catch (_) {}
    }

    function sanitizeConfig(raw) {
        const src = raw && typeof raw === 'object' ? raw : {};
        return {
            enabled: src.enabled !== undefined ? Boolean(src.enabled) : DEFAULT_CONFIG.enabled,
            uiLang: VALID_UI_LANGS.has(src.uiLang) ? src.uiLang : DEFAULT_CONFIG.uiLang,
            engineMode: VALID_MODES.has(src.engineMode) ? src.engineMode : DEFAULT_CONFIG.engineMode,
            mountTweets: src.mountTweets !== undefined ? Boolean(src.mountTweets) : DEFAULT_CONFIG.mountTweets,
            mountProfile: src.mountProfile !== undefined ? Boolean(src.mountProfile) : DEFAULT_CONFIG.mountProfile,
            mountUserCells: src.mountUserCells !== undefined ? Boolean(src.mountUserCells) : DEFAULT_CONFIG.mountUserCells,
            mountHoverCards: src.mountHoverCards !== undefined ? Boolean(src.mountHoverCards) : DEFAULT_CONFIG.mountHoverCards,
            buttonVisibility: VALID_VISIBILITY.has(src.buttonVisibility) ? src.buttonVisibility : DEFAULT_CONFIG.buttonVisibility,
            iconStyle: VALID_ICON_STYLE.has(src.iconStyle) ? src.iconStyle : DEFAULT_CONFIG.iconStyle,
            iconTint: VALID_ICON_TINT.has(src.iconTint) ? src.iconTint : DEFAULT_CONFIG.iconTint,
            secondaryButton: VALID_SECONDARY.has(src.secondaryButton) ? src.secondaryButton : DEFAULT_CONFIG.secondaryButton,
            rightClickMute: src.rightClickMute !== undefined ? Boolean(src.rightClickMute) : DEFAULT_CONFIG.rightClickMute,
            protectFollowing: src.protectFollowing !== undefined ? Boolean(src.protectFollowing) : DEFAULT_CONFIG.protectFollowing,
            pacing: VALID_PACING.has(src.pacing) ? src.pacing : DEFAULT_CONFIG.pacing,
            cascadeHideSameUser: src.cascadeHideSameUser !== undefined ? Boolean(src.cascadeHideSameUser) : DEFAULT_CONFIG.cascadeHideSameUser,
            suppressNativeToast: src.suppressNativeToast !== undefined ? Boolean(src.suppressNativeToast) : DEFAULT_CONFIG.suppressNativeToast,
            enableHotkeys: src.enableHotkeys !== undefined ? Boolean(src.enableHotkeys) : DEFAULT_CONFIG.enableHotkeys,
            showFloatingDock: src.showFloatingDock !== undefined ? Boolean(src.showFloatingDock) : DEFAULT_CONFIG.showFloatingDock,
            recordSnippet: src.recordSnippet !== undefined ? Boolean(src.recordSnippet) : DEFAULT_CONFIG.recordSnippet,
        };
    }

    function sanitizeHistory(raw) {
        if (!Array.isArray(raw)) return [];
        const out = [];
        for (const item of raw) {
            if (!item || typeof item !== 'object') continue;
            const handle = normalizeHandle(item.handle);
            const userId = item.userId && /^\d+$/.test(String(item.userId)) ? String(item.userId) : '';
            if (!handle && !userId) continue;
            out.push({
                id: String(item.id || `h_${item.ts || Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
                handle,
                userId,
                name: String(item.name || handle || userId).slice(0, 80),
                avatar: typeof item.avatar === 'string' && item.avatar.startsWith('https://') ? item.avatar : '',
                action: item.action === 'mute' ? 'mute' : 'block',
                channel: String(item.channel || 'stealth'),
                status: item.status === 'undone' ? 'undone' : 'active',
                snippet: String(item.snippet || '').slice(0, 100),
                source: String(item.source || 'tweet'),
                ts: Number(item.ts) || Date.now(),
            });
            if (out.length >= MAX_HISTORY) break;
        }
        return out;
    }

    function sanitizeWhitelist(raw) {
        if (!Array.isArray(raw)) return [];
        const seen = new Set();
        const out = [];
        for (const entry of raw) {
            const h = normalizeHandle(typeof entry === 'string' ? entry : entry?.handle);
            if (!h) continue;
            const k = h.toLowerCase();
            if (seen.has(k)) continue;
            seen.add(k);
            out.push(h);
            if (out.length >= MAX_WHITELIST) break;
        }
        return out;
    }

    function sanitizeStats(raw) {
        const src = raw && typeof raw === 'object' ? raw : {};
        const today = getTodayKey();
        const sameDay = src.day === today;
        return {
            day: today,
            todayBlocks: sameDay ? Math.max(0, Number(src.todayBlocks) || 0) : 0,
            todayMutes: sameDay ? Math.max(0, Number(src.todayMutes) || 0) : 0,
            totalBlocks: Math.max(0, Number(src.totalBlocks) || 0),
            totalMutes: Math.max(0, Number(src.totalMutes) || 0),
            totalUndos: Math.max(0, Number(src.totalUndos) || 0),
            stealthOk: Math.max(0, Number(src.stealthOk) || 0),
            apiOk: Math.max(0, Number(src.apiOk) || 0),
            confirmOk: Math.max(0, Number(src.confirmOk) || 0),
        };
    }

    function parseStoredJson(key, fallback) {
        const raw = gmGet(key, STORAGE_MISSING);
        if (raw === STORAGE_MISSING) return fallback;
        if (typeof raw === 'string') {
            try { return JSON.parse(raw); } catch (_) { return fallback; }
        }
        return raw;
    }

    let config = sanitizeConfig(parseStoredJson(KEYS.CONFIG, DEFAULT_CONFIG));
    let historyList = sanitizeHistory(parseStoredJson(KEYS.HISTORY, []));
    let whitelist = sanitizeWhitelist(parseStoredJson(KEYS.WHITELIST, []));
    let whitelistSet = new Set(whitelist.map((h) => h.toLowerCase()));
    let stats = sanitizeStats(parseStoredJson(KEYS.STATS, {}));

    function persistConfig() {
        gmSet(KEYS.CONFIG, JSON.stringify({ __tab: TAB_ID, data: config }));
    }
    function persistHistory() {
        gmSet(KEYS.HISTORY, JSON.stringify({ __tab: TAB_ID, data: historyList }));
    }
    function persistWhitelist() {
        whitelistSet = new Set(whitelist.map((h) => h.toLowerCase()));
        gmSet(KEYS.WHITELIST, JSON.stringify({ __tab: TAB_ID, data: whitelist }));
    }
    function persistStats() {
        gmSet(KEYS.STATS, JSON.stringify({ __tab: TAB_ID, data: stats }));
    }

    // Unwrap cross-tab envelope format on boot
    {
        const rawCfg = parseStoredJson(KEYS.CONFIG, null);
        if (rawCfg && rawCfg.data) config = sanitizeConfig(rawCfg.data);
        const rawHist = parseStoredJson(KEYS.HISTORY, null);
        if (rawHist && Array.isArray(rawHist.data)) historyList = sanitizeHistory(rawHist.data);
        const rawWl = parseStoredJson(KEYS.WHITELIST, null);
        if (rawWl && Array.isArray(rawWl.data)) {
            whitelist = sanitizeWhitelist(rawWl.data);
            whitelistSet = new Set(whitelist.map((h) => h.toLowerCase()));
        }
        const rawSt = parseStoredJson(KEYS.STATS, null);
        if (rawSt && rawSt.data) stats = sanitizeStats(rawSt.data);
    }

    /* =========================================================================
     * 2. Dual-Stack Detection (xweb vs rweb), Relay Store Bridge & User Cache
     * ========================================================================= */

    let detectedSiteStack = 'auto'; // 'xweb' | 'rweb' | 'auto'
    let cachedXwebRouter = null;
    let lastRouterProbeAt = 0;

    let liveBearerToken = DEFAULT_WEB_BEARER;
    let liveClientLang = (navigator.language || 'en').split('-')[0] || 'en';
    let selfHandle = '';
    let selfUserId = '';
    let currentTheme = 'dark'; // 'dark' (Lights Out #000) | 'dim' (#15202b) | 'light' (#fff)

    const userByHandle = new Map();
    const userById = new Map();

    const sessionBlockedHandles = new Set();
    const sessionMutedHandles = new Set();
    const inFlightHandles = new Set();

    const actionQueue = [];
    let isQueueRunning = false;
    let lastActionFinishedAt = 0;
    let rateLimitUntil = 0;
    let stealthGuardTimer = null;
    let nativeToastMuteTimer = null;

    const undoStack = [];
    const networkWaiters = [];

    let lastHoveredTweet = null;
    let lastHoveredUserCell = null;

    let uiRefs = null;
    let toastHost = null;
    let activeToastCtrl = null;
    let activeConfirmOverlay = null;
    let activePanelTab = 'engine';
    let historySearchQuery = '';
    let domBooted = false;
    let stylesInjected = false;

    function detectSiteStack() {
        const setStack = (val) => {
            detectedSiteStack = val;
            if (document.documentElement) document.documentElement.dataset.xqbStack = val;
            return val;
        };
        try {
            for (const s of document.querySelectorAll('script[src]')) {
                const src = s.getAttribute('src') || '';
                if (/\/x-web\/x-web\/entry-client/i.test(src)) return setStack('xweb');
                if (/\/responsive-web\/client-web/i.test(src)) return setStack('rweb');
            }
            if (document.querySelector('[data-slot^="xds-"], [data-base-ui-portal], [data-page-header], [data-who-to-follow], [data-navigation-stop]')) {
                return setStack('xweb');
            }
            if (document.querySelector('article[data-testid="tweet"], [data-testid="primaryColumn"], [data-testid="SideNav_AccountSwitcher_Button"], #layers [data-testid]')) {
                return setStack('rweb');
            }
            if (document.querySelector('article:not([data-testid])')) {
                return setStack('xweb');
            }
        } catch (_) {}
        return setStack(detectedSiteStack);
    }

    function isXwebStack() {
        return detectSiteStack() === 'xweb';
    }

    // Locate xweb's TanStack Router + Relay environment once from React Fiber root
    function findXwebRouter() {
        if (cachedXwebRouter) return cachedXwebRouter;
        const now = Date.now();
        if (now - lastRouterProbeAt < 1200) return null;
        lastRouterProbeAt = now;

        try {
            const visited = new Set();
            for (const target of [document.querySelector('main'), document.querySelector('article'), document]) {
                if (!target) continue;
                const keys = Object.keys(target).filter((k) => /^__react(?:Fiber|Container)\$/.test(k));
                for (const key of keys) {
                    let fiber = target[key];
                    let guard = 0;
                    while (fiber?.return && guard++ < 80) fiber = fiber.return;
                    const root = fiber?.stateNode?.current;
                    if (!root) continue;

                    const stack = [root];
                    let steps = 0;
                    while (stack.length && steps++ < 1200) {
                        const node = stack.pop();
                        if (!node || visited.has(node)) continue;
                        visited.add(node);
                        for (const cand of [node.memoizedProps?.router, node.memoizedProps?.value]) {
                            if (
                                typeof cand?.navigate === 'function' &&
                                typeof cand?.subscribe === 'function' &&
                                typeof cand?.options?.context?.relayEnvironment?.getStore === 'function'
                            ) {
                                cachedXwebRouter = cand;
                                return cand;
                            }
                        }
                        if (node.sibling) stack.push(node.sibling);
                        if (node.child) stack.push(node.child);
                    }
                }
            }
        } catch (_) {}
        return null;
    }

    function readRelayTweetAuthorById(tweetId) {
        if (!tweetId || !/^\d+$/.test(String(tweetId))) return null;
        try {
            const router = findXwebRouter();
            const source = router?.options?.context?.relayEnvironment?.getStore()?.getSource();
            if (typeof source?.get !== 'function') return null;

            const at = (rec, ...fields) => {
                for (const f of fields) {
                    rec = rec?.[f];
                    if (typeof rec?.__ref === 'string') rec = source.get(rec.__ref);
                }
                return rec ?? null;
            };

            let tweet = source.get(btoa(`Tweet:${tweetId}`));
            if (!tweet || String(tweet.rest_id) !== String(tweetId)) return null;

            // Unwrap repost wrapper if present in Relay record
            const rt = at(tweet, 'retweeted_status_result', 'result');
            if (rt) tweet = at(rt, 'tweet') || rt;

            const result = at(tweet, 'core', 'user_results', 'result');
            const user = at(result, 'user') || result;
            if (!user) return null;

            const handle = normalizeHandle(at(user, 'core', 'screen_name') || at(user, 'legacy', 'screen_name') || '');
            const uid = user.rest_id ? String(user.rest_id) : '';
            if (!handle && !uid) return null;

            const followingVal = at(user, 'relationship_perspectives', 'following');
            const info = {
                handle,
                userId: uid,
                name: at(user, 'core', 'name') || at(user, 'legacy', 'name') || handle,
                avatar: at(user, 'avatar', 'image_url') || at(user, 'legacy', 'profile_image_url_https') || '',
                following: followingVal !== null && followingVal !== undefined ? Boolean(followingVal) : undefined,
            };
            upsertUserCache(info);
            return info;
        } catch (_) {
            return null;
        }
    }

    function upsertUserCache(info) {
        if (!info || typeof info !== 'object') return;
        const h = normalizeHandle(info.handle || info.screen_name);
        const uid = info.userId || info.rest_id || info.id_str;
        const cleanUid = uid && /^\d+$/.test(String(uid)) ? String(uid) : '';
        if (!h && !cleanUid) return;

        const key = h ? h.toLowerCase() : '';
        const existing = (key && userByHandle.get(key)) || (cleanUid && userById.get(cleanUid)) || {};
        const merged = {
            handle: h || existing.handle || '',
            userId: cleanUid || existing.userId || '',
            name: info.name || existing.name || h || '',
            avatar: info.avatar || info.profile_image_url_https || existing.avatar || '',
            following: info.following !== undefined ? Boolean(info.following) : existing.following,
            blocking: info.blocking !== undefined ? Boolean(info.blocking) : existing.blocking,
            muting: info.muting !== undefined ? Boolean(info.muting) : existing.muting,
            verified: info.verified !== undefined ? Boolean(info.verified) : existing.verified,
            updatedAt: Date.now(),
        };

        if (merged.handle) {
            const lk = merged.handle.toLowerCase();
            userByHandle.delete(lk);
            userByHandle.set(lk, merged);
            if (userByHandle.size > MAX_USER_CACHE) {
                const oldest = userByHandle.keys().next().value;
                if (oldest) userByHandle.delete(oldest);
            }
        }
        if (merged.userId) {
            userById.delete(merged.userId);
            userById.set(merged.userId, merged);
            if (userById.size > MAX_USER_CACHE) {
                const oldest = userById.keys().next().value;
                if (oldest) userById.delete(oldest);
            }
        }
    }

    function lookupCachedUser(handle, userId = '') {
        const k = handleKey(handle);
        if (k && userByHandle.has(k)) return userByHandle.get(k);
        if (userId && userById.has(String(userId))) return userById.get(String(userId));
        return null;
    }

    function detectSelfIdentity() {
        // 1. xweb authoritative router context (viewerScreenName / viewerId)
        try {
            const ctx = findXwebRouter()?.options?.context;
            if (ctx?.viewerId && /^\d+$/.test(String(ctx.viewerId))) selfUserId = String(ctx.viewerId);
            if (ctx?.viewerScreenName) {
                const h = normalizeHandle(ctx.viewerScreenName);
                if (h) selfHandle = h;
            }
        } catch (_) {}

        // 2. Parse numeric user ID from twid cookie (e.g. u%3D1234567890)
        if (!selfUserId) {
            try {
                const rawTwid = decodeURIComponent(getCookie('twid') || '');
                const m = rawTwid.match(/u=(\d+)/);
                if (m) selfUserId = m[1];
            } catch (_) {}
        }

        // 3. Account switcher button (rweb SideNav or xweb left-rail avatar button)
        if (!selfHandle) {
            const switcher = document.querySelector('[data-testid="SideNav_AccountSwitcher_Button"]')
                || safeQuery(document, 'header button:has(.x-avatar)');
            if (switcher) {
                for (const sp of switcher.querySelectorAll('span')) {
                    const txt = (sp.textContent || '').trim();
                    if (txt.startsWith('@')) {
                        const h = normalizeHandle(txt);
                        if (h) { selfHandle = h; break; }
                    }
                }
            }
        }

        // 4. Profile nav link fallback (works on both rweb and xweb left nav)
        if (!selfHandle) {
            const profileNav = document.querySelector('a[data-testid="AppTabBar_Profile_Link"]')
                || safeQuery(document, 'nav:has(> a[href="/home"]) > a[href^="/"]:has([data-icon*="person" i], [data-icon*="profile" i])');
            if (profileNav) {
                const h = normalizeHandle(profileNav.getAttribute('href') || '');
                if (h) selfHandle = h;
            }
        }

        // 5. Reverse-lookup from passive cache using selfUserId
        if (!selfHandle && selfUserId && userById.has(selfUserId)) {
            selfHandle = userById.get(selfUserId).handle || '';
        }
    }

    function isSelfUser(handle, userId = '') {
        detectSelfIdentity();
        if (selfUserId && userId && String(userId) === selfUserId) return true;
        if (selfHandle && handle && handleKey(handle) === selfHandle.toLowerCase()) return true;
        return false;
    }

    function isWhitelisted(handle) {
        const k = handleKey(handle);
        return Boolean(k && whitelistSet.has(k));
    }

    function detectTheme() {
        const target = document.body || document.documentElement;
        if (!target) return currentTheme;
        try {
            const bg = window.getComputedStyle(target).backgroundColor || window.getComputedStyle(document.documentElement).backgroundColor || '';
            const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
            if (m) {
                const r = Number(m[1]);
                const g = Number(m[2]);
                const b = Number(m[3]);
                const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
                if (lum > 180) currentTheme = 'light';
                else if (b > 28 && r > 12) currentTheme = 'dim';
                else currentTheme = 'dark';
            }
        } catch (_) {}
        if (document.documentElement) {
            document.documentElement.dataset.xqbTheme = currentTheme;
        }
        return currentTheme;
    }

    /* =========================================================================
     * 3. Read-Only Passive Network Observer (api.x.com + /i/api/ Dual-Stack)
     * ========================================================================= */

    const GRAPHQL_HARVEST_RE = /(?:\/i\/api\/|https:\/\/api\.x\.com\/)(?:graphql\/|2\/timeline\/|1\.1\/(?:blocks|mutes|friends|followers|users|statuses)\/)/i;
    const MUTATION_WATCH_RE = /(?:\/i\/api\/|https:\/\/api\.x\.com\/)(?:1\.1\/(blocks|mutes\/users)\/(create|destroy)\.json|graphql\/[^/]+\/.*(?:Block|Unblock|Mute|Unmute))/i;

    function notifyNetworkWaiters(evt) {
        for (let i = networkWaiters.length - 1; i >= 0; i--) {
            const w = networkWaiters[i];
            if (w.match(evt)) {
                networkWaiters.splice(i, 1);
                clearTimeout(w.timer);
                w.resolve(evt);
            }
        }
    }

    function waitForNetworkMutation(kind, mode, timeoutMs = 2400) {
        return new Promise((resolve) => {
            const entry = {
                match: (evt) => evt.kind === kind && evt.mode === mode,
                resolve,
                timer: null,
            };
            entry.timer = setTimeout(() => {
                const idx = networkWaiters.indexOf(entry);
                if (idx !== -1) networkWaiters.splice(idx, 1);
                resolve(null);
            }, timeoutMs);
            networkWaiters.push(entry);
        });
    }

    function captureAuthHeadersFromAny(headersObj) {
        if (!headersObj) return;
        try {
            if (typeof Headers !== 'undefined' && headersObj instanceof Headers) {
                const auth = headersObj.get('authorization');
                const lang = headersObj.get('x-twitter-client-language');
                if (auth && auth.startsWith('Bearer ')) liveBearerToken = auth;
                if (lang) liveClientLang = lang;
                return;
            }
            if (Array.isArray(headersObj)) {
                for (const pair of headersObj) {
                    if (!Array.isArray(pair) || pair.length < 2) continue;
                    const k = String(pair[0]).toLowerCase();
                    if (k === 'authorization' && String(pair[1]).startsWith('Bearer ')) liveBearerToken = String(pair[1]);
                    else if (k === 'x-twitter-client-language' && pair[1]) liveClientLang = String(pair[1]);
                }
                return;
            }
            if (typeof headersObj === 'object') {
                for (const [k, v] of Object.entries(headersObj)) {
                    const lk = k.toLowerCase();
                    if (lk === 'authorization' && typeof v === 'string' && v.startsWith('Bearer ')) liveBearerToken = v;
                    else if (lk === 'x-twitter-client-language' && typeof v === 'string' && v) liveClientLang = v;
                }
            }
        } catch (_) {}
    }

    // Bounded iterative traversal of X GraphQL payloads (strict node cap to prevent jank)
    function harvestUsersFromPayload(root) {
        if (!root || typeof root !== 'object') return;
        const stack = [root];
        let visited = 0;
        const MAX_NODES = 1800;

        while (stack.length > 0 && visited < MAX_NODES) {
            const cur = stack.pop();
            visited++;
            if (!cur || typeof cur !== 'object') continue;

            const restId = cur.rest_id || cur.id_str;
            const legacy = cur.legacy && typeof cur.legacy === 'object' ? cur.legacy : null;
            const core = cur.core && typeof cur.core === 'object' ? cur.core : null;

            const screenName = legacy?.screen_name || core?.screen_name || cur.screen_name;
            if (screenName && typeof screenName === 'string') {
                const rel = cur.relationship_perspectives || legacy || {};
                upsertUserCache({
                    handle: screenName,
                    userId: restId,
                    name: legacy?.name || core?.name || cur.name || '',
                    avatar: cur.avatar?.image_url || legacy?.profile_image_url_https || cur.profile_image_url_https || '',
                    following: rel.following !== undefined ? Boolean(rel.following) : (legacy?.following !== undefined ? Boolean(legacy.following) : undefined),
                    blocking: rel.blocking !== undefined ? Boolean(rel.blocking) : (legacy?.blocking !== undefined ? Boolean(legacy.blocking) : undefined),
                    muting: rel.muting !== undefined ? Boolean(rel.muting) : (legacy?.muting !== undefined ? Boolean(legacy.muting) : undefined),
                    verified: Boolean(cur.is_blue_verified || cur.verification?.is_blue_verified || legacy?.verified),
                });
            }

            if (Array.isArray(cur)) {
                for (let i = cur.length - 1; i >= 0; i--) {
                    const child = cur[i];
                    if (child && typeof child === 'object') stack.push(child);
                }
            } else {
                for (const key of Object.keys(cur)) {
                    if (key === 'entities' || key === 'extended_entities' || key === 'card' || key === 'clientEventInfo') continue;
                    const child = cur[key];
                    if (child && typeof child === 'object') stack.push(child);
                }
            }
        }
    }

    function handleObservedMutationResponse(url, status, bodyText) {
        const isBlock = /blocks\/(create|destroy)\.json|Block/i.test(url);
        const isMute = /mutes\/users\/(create|destroy)\.json|Mute/i.test(url);
        if (!isBlock && !isMute) return;

        const kind = isBlock ? 'block' : 'mute';
        const mode = /destroy|Unblock|Unmute/i.test(url) ? 'destroy' : 'create';

        let parsed = null;
        if (bodyText && bodyText.trim().startsWith('{')) {
            try { parsed = JSON.parse(bodyText); } catch (_) {}
        }

        if (status === 429) {
            rateLimitUntil = Date.now() + RATE_LIMIT_COOLDOWN_MS;
            updateDockStatus();
        }

        if (parsed && (parsed.screen_name || parsed.id_str)) {
            upsertUserCache({
                handle: parsed.screen_name,
                userId: parsed.id_str,
                name: parsed.name,
                avatar: parsed.profile_image_url_https,
                blocking: kind === 'block' ? mode === 'create' : undefined,
                muting: kind === 'mute' ? mode === 'create' : undefined,
            });
        }

        notifyNetworkWaiters({
            kind,
            mode,
            status,
            ok: status >= 200 && status < 300,
            user: parsed && (parsed.screen_name || parsed.id_str) ? {
                handle: normalizeHandle(parsed.screen_name || ''),
                userId: parsed.id_str ? String(parsed.id_str) : '',
                name: parsed.name || '',
                avatar: parsed.profile_image_url_https || '',
            } : null,
        });
    }

    function installPassiveNetworkObserver() {
        // 1. Non-mutating fetch observer (uses response.clone() read-only)
        try {
            const origFetch = win.fetch;
            if (typeof origFetch === 'function' && !origFetch.__xqbWrapped) {
                const wrappedFetch = function (input, init) {
                    let url = '';
                    try {
                        url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
                        if (url.includes('/i/api/') || url.includes('api.x.com/')) {
                            if (init && init.headers) captureAuthHeadersFromAny(init.headers);
                            if (input && typeof input === 'object' && input.headers) captureAuthHeadersFromAny(input.headers);
                        }
                    } catch (_) {}

                    const promise = origFetch.apply(this, arguments);

                    if (url && (GRAPHQL_HARVEST_RE.test(url) || MUTATION_WATCH_RE.test(url))) {
                        const isMut = MUTATION_WATCH_RE.test(url);
                        promise.then((res) => {
                            if (!res) return;
                            try {
                                const cloned = res.clone();
                                cloned.text().then((txt) => {
                                    if (isMut) handleObservedMutationResponse(url, res.status, txt);
                                    if (res.ok && txt && txt.length < 2500000 && txt.trim().startsWith('{')) {
                                        try { harvestUsersFromPayload(JSON.parse(txt)); } catch (_) {}
                                    }
                                }).catch(() => {});
                            } catch (_) {}
                        }).catch(() => {});
                    }
                    return promise;
                };
                wrappedFetch.__xqbWrapped = true;
                win.fetch = wrappedFetch;
            }
        } catch (_) {}

        // 2. WeakMap-backed XHR observer (zero custom properties stamped onto XHR instances)
        try {
            const XHR = win.XMLHttpRequest;
            if (XHR && XHR.prototype && !XHR.prototype.__xqbWrapped) {
                const xhrMeta = new WeakMap();
                const origOpen = XHR.prototype.open;
                const origSetHeader = XHR.prototype.setRequestHeader;
                const origSend = XHR.prototype.send;

                XHR.prototype.open = function (method, url) {
                    try {
                        xhrMeta.set(this, { method: String(method || 'GET'), url: String(url || '') });
                    } catch (_) {}
                    return origOpen.apply(this, arguments);
                };

                XHR.prototype.setRequestHeader = function (name, value) {
                    try {
                        const lk = String(name || '').toLowerCase();
                        if (lk === 'authorization' && typeof value === 'string' && value.startsWith('Bearer ')) {
                            liveBearerToken = value;
                        } else if (lk === 'x-twitter-client-language' && value) {
                            liveClientLang = String(value);
                        }
                    } catch (_) {}
                    return origSetHeader.apply(this, arguments);
                };

                XHR.prototype.send = function () {
                    const meta = xhrMeta.get(this);
                    if (meta && (GRAPHQL_HARVEST_RE.test(meta.url) || MUTATION_WATCH_RE.test(meta.url))) {
                        const isMut = MUTATION_WATCH_RE.test(meta.url);
                        this.addEventListener('load', () => {
                            try {
                                const txt = (this.responseType === '' || this.responseType === 'text') ? this.responseText : '';
                                if (isMut) handleObservedMutationResponse(meta.url, this.status, txt);
                                if (this.status >= 200 && this.status < 300 && txt && txt.length < 2500000 && txt.trim().startsWith('{')) {
                                    harvestUsersFromPayload(JSON.parse(txt));
                                }
                            } catch (_) {}
                        }, { once: true });
                    }
                    return origSend.apply(this, arguments);
                };

                XHR.prototype.__xqbWrapped = true;
            }
        } catch (_) {}
    }

    /* =========================================================================
     * 4. Dual-Stack Author Resolver (DOM + Relay Store + React Fiber + Cache)
     * ========================================================================= */

    function isInsideQuoteFrame(node, boundaryArticle) {
        if (!node || !boundaryArticle) return false;
        const xdsQuote = node.closest(XWEB_QUOTE_FRAME_SELECTOR);
        if (xdsQuote && boundaryArticle.contains(xdsQuote)) return true;
        const rwebQuote = node.closest('[role="link"][tabindex="0"]');
        if (rwebQuote && boundaryArticle.contains(rwebQuote)) return true;
        return false;
    }

    function extractUserFromReactFiber(domNode) {
        if (!domNode) return null;
        try {
            let fiberKey = '';
            for (const k of Object.keys(domNode)) {
                if (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')) {
                    fiberKey = k;
                    break;
                }
            }
            if (!fiberKey) return null;

            let fiber = domNode[fiberKey];
            for (let depth = 0; depth < 26 && fiber; depth++) {
                const props = fiber.memoizedProps || fiber.pendingProps;
                if (props && typeof props === 'object') {
                    const rawTweetObj = props.tweet || props.item?.tweet || props.entry?.content?.tweet;
                    const tweetObj = rawTweetObj?.retweeted_status_result?.result?.tweet
                        || rawTweetObj?.retweeted_status_result?.result
                        || rawTweetObj?.retweeted_status
                        || rawTweetObj;

                    // xweb Relay tweet stub: may carry rest_id -> query Relay store
                    if (tweetObj?.rest_id && !tweetObj.user && !tweetObj.core?.user_results?.result?.legacy) {
                        const relayInfo = readRelayTweetAuthorById(String(tweetObj.rest_id));
                        if (relayInfo) return relayInfo;
                    }

                    const userObj = props.user ||
                        tweetObj?.user ||
                        tweetObj?.core?.user_results?.result ||
                        props.userResult?.result;

                    if (userObj && typeof userObj === 'object') {
                        const leg = userObj.legacy || userObj;
                        const core = userObj.core || {};
                        const h = normalizeHandle(leg.screen_name || core.screen_name || userObj.screen_name || '');
                        const uid = userObj.rest_id || userObj.id_str || leg.id_str || '';
                        if (h || uid) {
                            const info = {
                                handle: h,
                                userId: /^\d+$/.test(String(uid)) ? String(uid) : '',
                                name: leg.name || core.name || userObj.name || '',
                                avatar: userObj.avatar?.image_url || leg.profile_image_url_https || '',
                                following: leg.following !== undefined ? Boolean(leg.following) : (userObj.relationship_perspectives?.following),
                                blocking: leg.blocking !== undefined ? Boolean(leg.blocking) : (userObj.relationship_perspectives?.blocking),
                                muting: leg.muting !== undefined ? Boolean(leg.muting) : (userObj.relationship_perspectives?.muting),
                            };
                            upsertUserCache(info);
                            return info;
                        }
                    }

                    if (typeof props.screenName === 'string' && normalizeHandle(props.screenName)) {
                        const info = {
                            handle: normalizeHandle(props.screenName),
                            userId: props.userId && /^\d+$/.test(String(props.userId)) ? String(props.userId) : '',
                            name: '',
                            avatar: '',
                        };
                        upsertUserCache(info);
                        return info;
                    }
                }
                fiber = fiber.return;
            }
        } catch (_) {}
        return null;
    }

    function extractOuterUserNameEl(article) {
        const list = article.querySelectorAll('[data-testid="User-Name"]');
        for (const node of list) {
            if (isInsideQuoteFrame(node, article)) continue;
            return node;
        }
        return list[0] || null;
    }

    function extractStatusPathFromArticle(article) {
        // 1. xweb outer wrapper [data-href="/handle/status/12345"]
        const dataHrefHost = article.closest('[data-href]');
        const dh = dataHrefHost?.getAttribute('data-href') || '';
        if (/^\/[A-Za-z0-9_]{1,20}\/status\/\d+/.test(dh)) return dh;

        // 2. xweb timestamp / permalink anchor
        for (const a of article.querySelectorAll('a[href*="/status/"]')) {
            if (isInsideQuoteFrame(a, article)) continue;
            const href = a.getAttribute('href') || '';
            if (/^\/[A-Za-z0-9_]{1,20}\/status\/\d+/.test(href)) return href;
        }

        // 3. Focused post on status detail URL
        try {
            if (article.closest(XWEB_FOCUSED_TWEET_SELECTOR) && /^\/[A-Za-z0-9_]{1,20}\/status\/\d+/.test(location.pathname)) {
                return location.pathname;
            }
        } catch (_) {}
        return '';
    }

    function extractTweetAuthorInfo(article) {
        if (!article || !article.isConnected) return null;

        let handle = '';
        let name = '';
        let avatar = '';
        let userId = '';
        let tweetId = '';
        let following;

        // 1. Fast permalink / data-href parse (works on both xweb and rweb!)
        const statusPath = extractStatusPathFromArticle(article);
        const statusMatch = /^\/([A-Za-z0-9_]{1,20})\/status\/(\d+)/.exec(statusPath);
        if (statusMatch) {
            handle = normalizeHandle(statusMatch[1]);
            tweetId = statusMatch[2];
        }

        // 2. Classic rweb [data-testid="User-Name"] parse
        const userNameEl = extractOuterUserNameEl(article);
        if (userNameEl) {
            for (const a of userNameEl.querySelectorAll('a[href^="/"]')) {
                const href = a.getAttribute('href') || '';
                if (!handle) {
                    const h = normalizeHandle(href);
                    if (h) handle = h;
                }
                const txt = (a.textContent || '').trim();
                if (!name && txt && !txt.startsWith('@')) name = txt;
            }
            if (!handle) {
                for (const sp of userNameEl.querySelectorAll('span')) {
                    const txt = (sp.textContent || '').trim();
                    if (txt.startsWith('@')) {
                        const h = normalizeHandle(txt);
                        if (h) { handle = h; break; }
                    }
                }
            }
        }

        // 3. xweb DOM author & avatar parse (when User-Name testid is absent)
        if (!handle || !name || !avatar) {
            const rwebAvatar = article.querySelector('[data-testid="Tweet-User-Avatar"]');
            if (rwebAvatar && !isInsideQuoteFrame(rwebAvatar, article)) {
                if (!handle) {
                    const a = rwebAvatar.querySelector('a[href^="/"]');
                    if (a) handle = normalizeHandle(a.getAttribute('href') || '');
                }
                const img = rwebAvatar.querySelector('img[src]');
                if (img && !avatar) avatar = img.getAttribute('src') || '';
            }

            // xweb avatar link (`a:has(> .x-avatar)` or `img[src*="profile_images"]`)
            for (const a of article.querySelectorAll('a[href^="/"]')) {
                if (isInsideQuoteFrame(a, article)) continue;
                const href = a.getAttribute('href') || '';
                const m = /^\/([A-Za-z0-9_]{1,20})\/?$/.exec(href);
                if (!m) continue;
                const candHandle = normalizeHandle(m[1]);
                if (!candHandle) continue;

                // Skip social context retweeter link at top of reposts if we already know the post author from statusPath
                if (handle && candHandle.toLowerCase() !== handle.toLowerCase()) continue;
                if (!handle) handle = candHandle;

                if (!avatar) {
                    const img = a.querySelector('img[src]');
                    if (img) avatar = img.getAttribute('src') || '';
                }
                if (!name) {
                    const txt = (a.textContent || '').trim();
                    if (txt && !txt.startsWith('@') && txt.length <= 60) name = txt;
                }
                if (handle && name && avatar) break;
            }

            if (!handle) {
                for (const sp of article.querySelectorAll('span')) {
                    if (isInsideQuoteFrame(sp, article)) continue;
                    const txt = (sp.textContent || '').trim();
                    if (txt.startsWith('@')) {
                        const h = normalizeHandle(txt);
                        if (h) { handle = h; break; }
                    }
                }
            }
        }

        // 4. xweb Relay store enrichment (authoritative userId, following, display name & avatar)
        if (tweetId) {
            const relayInfo = readRelayTweetAuthorById(tweetId);
            if (relayInfo) {
                if (!handle && relayInfo.handle) handle = relayInfo.handle;
                if (!handle || handle.toLowerCase() === (relayInfo.handle || '').toLowerCase()) {
                    if (relayInfo.userId) userId = relayInfo.userId;
                    if (!name && relayInfo.name) name = relayInfo.name;
                    if (!avatar && relayInfo.avatar) avatar = relayInfo.avatar;
                    if (relayInfo.following !== undefined) following = relayInfo.following;
                }
            }
        }

        // 5. React Fiber enrichment (covers both rweb and xweb)
        if (!userId || following === undefined) {
            const fiberInfo = extractUserFromReactFiber(article);
            if (fiberInfo) {
                if (!handle && fiberInfo.handle) handle = fiberInfo.handle;
                if (!handle || handle.toLowerCase() === (fiberInfo.handle || '').toLowerCase()) {
                    if (!userId && fiberInfo.userId) userId = fiberInfo.userId;
                    if (!name && fiberInfo.name) name = fiberInfo.name;
                    if (!avatar && fiberInfo.avatar) avatar = fiberInfo.avatar;
                    if (following === undefined && fiberInfo.following !== undefined) following = fiberInfo.following;
                }
            }
        }

        // 6. Passive network cache enrichment
        const cached = lookupCachedUser(handle, userId);
        if (cached) {
            if (!handle && cached.handle) handle = cached.handle;
            if (!userId && cached.userId) userId = cached.userId;
            if (!name && cached.name) name = cached.name;
            if (!avatar && cached.avatar) avatar = cached.avatar;
            if (following === undefined && cached.following !== undefined) following = cached.following;
        }

        // 7. Optional post text snippet (rweb [data-testid="tweetText"] or xweb whitespace-pre-wrap)
        let snippet = '';
        if (config.recordSnippet) {
            const textNode = article.querySelector('[data-testid="tweetText"]')
                || Array.from(article.querySelectorAll('div[dir="auto"][class~="whitespace-pre-wrap"]:not(form *)')).find((n) => !isInsideQuoteFrame(n, article));
            if (textNode) snippet = (textNode.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 84);
        }

        if (!handle && !userId) return null;

        return {
            handle,
            userId,
            name: name || handle || userId,
            avatar,
            following: Boolean(following),
            snippet,
            source: 'tweet',
        };
    }

    function extractUserCellInfo(cell) {
        if (!cell || !cell.isConnected) return null;
        let handle = '';
        let name = '';
        let avatar = '';
        let userId = '';
        let following = false;

        // xweb user row often carries data-href="/<handle>"
        const dh = cell.getAttribute('data-href') || '';
        if (/^\/[A-Za-z0-9_]{1,20}\/?$/.test(dh)) {
            handle = normalizeHandle(dh);
        }

        if (!handle) {
            for (const a of cell.querySelectorAll('a[href^="/"]')) {
                const h = normalizeHandle(a.getAttribute('href') || '');
                if (h) { handle = h; break; }
            }
        }
        if (!handle) {
            for (const sp of cell.querySelectorAll('span')) {
                const txt = (sp.textContent || '').trim();
                if (txt.startsWith('@')) {
                    const h = normalizeHandle(txt);
                    if (h) { handle = h; break; }
                }
            }
        }

        const followBtn = cell.querySelector('button[data-testid$="-follow"], button[data-testid$="-unfollow"]');
        if (followBtn) {
            const m = (followBtn.getAttribute('data-testid') || '').match(/^(\d+)-(follow|unfollow)$/);
            if (m) {
                userId = m[1];
                following = m[2] === 'unfollow';
            }
        } else {
            // xweb text fallback for Following Guard before GraphQL cache warms up
            for (const b of cell.querySelectorAll('button[data-slot="xds-button"]')) {
                if (FOLLOWING_BTN_TEXT_RE.test((b.textContent || '').trim())) {
                    following = true;
                    break;
                }
            }
        }

        const firstLink = cell.querySelector('a[href^="/"] span') || cell.querySelector('span[dir="ltr"], span');
        if (firstLink) {
            const txt = (firstLink.textContent || '').trim();
            if (txt && !txt.startsWith('@')) name = txt;
        }
        const img = cell.querySelector('img[src*="profile_images"], .x-avatar img[src]');
        if (img) avatar = img.getAttribute('src') || '';

        const fiberInfo = extractUserFromReactFiber(cell);
        if (fiberInfo && (!handle || handle.toLowerCase() === (fiberInfo.handle || '').toLowerCase())) {
            if (!handle && fiberInfo.handle) handle = fiberInfo.handle;
            if (!userId && fiberInfo.userId) userId = fiberInfo.userId;
            if (!name && fiberInfo.name) name = fiberInfo.name;
            if (!avatar && fiberInfo.avatar) avatar = fiberInfo.avatar;
            if (fiberInfo.following !== undefined) following = Boolean(fiberInfo.following);
        }

        const cached = lookupCachedUser(handle, userId);
        if (cached) {
            if (!userId && cached.userId) userId = cached.userId;
            if (!name && cached.name) name = cached.name;
            if (!avatar && cached.avatar) avatar = cached.avatar;
            if (!following && cached.following) following = true;
        }

        if (!handle && !userId) return null;
        return { handle, userId, name: name || handle || userId, avatar, following, snippet: '', source: 'usercell' };
    }

    function extractProfileHeaderInfo() {
        const pathHandle = normalizeHandle((location.pathname || '').split('/')[1] || '');
        if (!pathHandle) return null;

        let name = '';
        let userId = '';
        let avatar = '';
        let following = false;

        const nameContainer = document.querySelector('[data-testid="UserName"]')
            || document.querySelector('main [class*="--profile-avatar-size:"] h1, main [class*="--profile-avatar-size:"] h2');
        if (nameContainer) {
            const firstSpan = nameContainer.querySelector('span') || nameContainer;
            const txt = (firstSpan.textContent || '').trim();
            if (txt && !txt.startsWith('@')) name = txt;
        }

        const followBtn = document.querySelector('[data-testid="placementTracking"] button[data-testid$="-follow"], [data-testid="placementTracking"] button[data-testid$="-unfollow"]');
        if (followBtn) {
            const m = (followBtn.getAttribute('data-testid') || '').match(/^(\d+)-(follow|unfollow)$/);
            if (m) {
                userId = m[1];
                following = m[2] === 'unfollow';
            }
        } else {
            const xwebHeader = document.querySelector('main [class*="--profile-avatar-size:"]');
            if (xwebHeader) {
                for (const b of xwebHeader.querySelectorAll('button[data-slot="xds-button"]')) {
                    if (FOLLOWING_BTN_TEXT_RE.test((b.textContent || '').trim())) {
                        following = true;
                        break;
                    }
                }
            }
        }

        const avatarImg = document.querySelector(`[data-testid="UserAvatar-Container-${pathHandle}"] img[src]`)
            || document.querySelector('main [class*="--profile-avatar-size:"] .x-avatar img[src], main [class*="--profile-avatar-size:"] img[src*="profile_images"]');
        if (avatarImg) avatar = avatarImg.getAttribute('src') || '';

        const cached = lookupCachedUser(pathHandle, userId);
        if (cached) {
            if (!userId && cached.userId) userId = cached.userId;
            if (!name && cached.name) name = cached.name;
            if (!avatar && cached.avatar) avatar = cached.avatar;
            if (!following && cached.following) following = true;
        }

        return {
            handle: pathHandle,
            userId,
            name: name || pathHandle,
            avatar,
            following,
            snippet: '',
            source: 'profile',
        };
    }

    function extractHoverCardInfo(card) {
        if (!card || !card.isConnected) return null;
        let handle = '';
        let name = '';
        let userId = '';
        let avatar = '';
        let following = false;

        const xwebAvatarLink = safeQuery(card, 'a:has(> .x-avatar)[href^="/"]');
        if (xwebAvatarLink) {
            handle = normalizeHandle(xwebAvatarLink.getAttribute('href') || '');
        }
        if (!handle) {
            for (const a of card.querySelectorAll('a[href^="/"]')) {
                const h = normalizeHandle(a.getAttribute('href') || '');
                if (h) { handle = h; break; }
            }
        }
        const followBtn = card.querySelector('button[data-testid$="-follow"], button[data-testid$="-unfollow"]');
        if (followBtn) {
            const m = (followBtn.getAttribute('data-testid') || '').match(/^(\d+)-(follow|unfollow)$/);
            if (m) {
                userId = m[1];
                following = m[2] === 'unfollow';
            }
        } else {
            for (const b of card.querySelectorAll('button[data-slot="xds-button"]')) {
                if (FOLLOWING_BTN_TEXT_RE.test((b.textContent || '').trim())) {
                    following = true;
                    break;
                }
            }
        }
        const img = card.querySelector('img[src*="profile_images"], .x-avatar img[src]');
        if (img) avatar = img.getAttribute('src') || '';
        const nameSpan = card.querySelector('a[href^="/"] span');
        if (nameSpan && !(nameSpan.textContent || '').trim().startsWith('@')) {
            name = (nameSpan.textContent || '').trim();
        }
        const cached = lookupCachedUser(handle, userId);
        if (cached) {
            if (!userId && cached.userId) userId = cached.userId;
            if (!name && cached.name) name = cached.name;
            if (!avatar && cached.avatar) avatar = cached.avatar;
            if (!following && cached.following) following = true;
        }
        if (!handle && !userId) return null;
        return { handle, userId, name: name || handle || userId, avatar, following, snippet: '', source: 'hovercard' };
    }

    /* =========================================================================
     * 5. Official X REST v1.1 Channel (Dual-Endpoint: /i/api + api.x.com)
     * ========================================================================= */

    async function callSingleXRestEndpoint(fullUrl, bodyStr, ct0) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
        try {
            const res = await rawFetch(fullUrl, {
                method: 'POST',
                credentials: 'include',
                signal: controller.signal,
                headers: {
                    'authorization': liveBearerToken || DEFAULT_WEB_BEARER,
                    'x-csrf-token': ct0,
                    'x-twitter-auth-type': 'OAuth2Session',
                    'x-twitter-active-user': 'yes',
                    'x-twitter-client-language': liveClientLang || 'en',
                    'content-type': 'application/x-www-form-urlencoded',
                },
                body: bodyStr,
            });

            if (res.status === 429) {
                rateLimitUntil = Date.now() + RATE_LIMIT_COOLDOWN_MS;
                updateDockStatus();
                return { ok: false, status: 429, reason: 'rate_limit', message: t('errRateLimit') };
            }

            let data = null;
            try { data = await res.json(); } catch (_) {}

            if (res.ok) {
                if (data && (data.screen_name || data.id_str)) {
                    upsertUserCache({
                        handle: data.screen_name,
                        userId: data.id_str,
                        name: data.name,
                        avatar: data.profile_image_url_https,
                    });
                }
                return { ok: true, status: res.status, data };
            }

            const errMsg = data?.errors?.[0]?.message || `HTTP ${res.status}`;
            return { ok: false, status: res.status, reason: 'http_error', message: errMsg };
        } catch (err) {
            const isTimeout = err && err.name === 'AbortError';
            return { ok: false, status: 0, reason: isTimeout ? 'timeout' : 'network', message: isTimeout ? t('errTimeout') : t('errNetwork') };
        } finally {
            clearTimeout(timer);
        }
    }

    async function callOfficialXRestApi(restPath, params) {
        const ct0 = getCookie('ct0');
        if (!ct0) {
            return { ok: false, status: 401, reason: 'unauth', message: t('errUnauth') };
        }

        const body = new URLSearchParams();
        for (const [k, v] of Object.entries(params || {})) {
            if (v !== undefined && v !== null && String(v) !== '') body.set(k, String(v));
        }
        const bodyStr = body.toString();

        // Try same-origin /i/api first, and fallback to api.x.com on xweb if 404
        const primaryUrl = `${location.origin}/i/api${restPath}`;
        const primary = await callSingleXRestEndpoint(primaryUrl, bodyStr, ct0);
        if (primary.ok || primary.status === 429 || primary.status === 401) return primary;

        if (isXwebStack() && (primary.status === 404 || primary.status === 0)) {
            const altUrl = `https://api.x.com${restPath}`;
            const alt = await callSingleXRestEndpoint(altUrl, bodyStr, ct0);
            if (alt.ok || alt.status === 429) return alt;
        }
        return primary;
    }

    async function apiBlockUser(user) {
        return callOfficialXRestApi('/1.1/blocks/create.json', user.userId ? { user_id: user.userId } : { screen_name: user.handle });
    }

    async function apiUnblockUser(user) {
        return callOfficialXRestApi('/1.1/blocks/destroy.json', user.userId ? { user_id: user.userId } : { screen_name: user.handle });
    }

    async function apiMuteUser(user) {
        return callOfficialXRestApi('/1.1/mutes/users/create.json', user.userId ? { user_id: user.userId } : { screen_name: user.handle });
    }

    async function apiUnmuteUser(user) {
        return callOfficialXRestApi('/1.1/mutes/users/destroy.json', user.userId ? { user_id: user.userId } : { screen_name: user.handle });
    }

    /* =========================================================================
     * 6. Dual-Stack Zero-Flicker Stealth Native UI Pipeline (xweb + rweb)
     * ========================================================================= */

    function safeClick(node) {
        if (!node || !node.isConnected) return false;
        try {
            if (typeof node.click === 'function') {
                node.click();
                return true;
            }
            node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: window, button: 0 }));
            return true;
        } catch (_) {
            return false;
        }
    }

    function dispatchPointerOpen(node) {
        if (!node || !node.isConnected) return;
        try {
            if (typeof PointerEvent === 'function') {
                node.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, composed: true, pointerType: 'mouse', button: 0, buttons: 1 }));
            }
            node.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, composed: true, button: 0, buttons: 1 }));
            if (typeof PointerEvent === 'function') {
                node.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, composed: true, pointerType: 'mouse', button: 0, buttons: 0 }));
            }
            node.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, composed: true, button: 0, buttons: 0 }));
        } catch (_) {}
    }

    function sendEscapeKey() {
        try {
            const evt = new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true, cancelable: true });
            document.dispatchEvent(evt);
            if (document.activeElement) document.activeElement.dispatchEvent(evt);
        } catch (_) {}
    }

    function getPortalObservationRoot() {
        // In xweb, Base UI portals mount directly under body or body > .contents (no #layers)
        if (isXwebStack()) return document.body || document.documentElement;
        return document.getElementById('layers') || document.body || document.documentElement;
    }

    function enableStealthLayers() {
        clearTimeout(stealthGuardTimer);
        document.documentElement.classList.add('xqb-stealth-active');
        stealthGuardTimer = setTimeout(() => {
            document.documentElement.classList.remove('xqb-stealth-active');
        }, STEALTH_HARD_GUARD_MS);
    }

    function disableStealthLayers() {
        clearTimeout(stealthGuardTimer);
        document.documentElement.classList.remove('xqb-stealth-active');
    }

    function pulseSuppressNativeToast(ms = 2400) {
        if (!config.suppressNativeToast) return;
        clearTimeout(nativeToastMuteTimer);
        document.documentElement.classList.add('xqb-mute-native-toast');
        nativeToastMuteTimer = setTimeout(() => {
            document.documentElement.classList.remove('xqb-mute-native-toast');
        }, ms);
    }

    function waitForDomMatch(finderFn, timeoutMs = STEALTH_STEP_TIMEOUT_MS, observeRoot = null) {
        const immediate = finderFn();
        if (immediate) return Promise.resolve(immediate);

        return new Promise((resolve) => {
            let done = false;
            let pollId = null;
            let timerId = null;
            const root = observeRoot || getPortalObservationRoot();

            const finish = (val) => {
                if (done) return;
                done = true;
                obs.disconnect();
                clearInterval(pollId);
                clearTimeout(timerId);
                resolve(val);
            };

            const check = () => {
                const hit = finderFn();
                if (hit) finish(hit);
            };

            const obs = new MutationObserver(check);
            obs.observe(root, { childList: true, subtree: true });
            pollId = setInterval(check, 24);
            timerId = setTimeout(() => finish(null), timeoutMs);
        });
    }

    function waitForElementGone(checkPresentFn, timeoutMs = 480) {
        if (!checkPresentFn()) return Promise.resolve(true);
        return new Promise((resolve) => {
            let done = false;
            const finish = (val) => {
                if (done) return;
                done = true;
                obs.disconnect();
                clearTimeout(tid);
                resolve(val);
            };
            const obs = new MutationObserver(() => {
                if (!checkPresentFn()) finish(true);
            });
            obs.observe(document.body || document.documentElement, { childList: true, subtree: true });
            const tid = setTimeout(() => finish(false), timeoutMs);
        });
    }

    function queryOpenMenuItems() {
        const out = [];
        // New xweb (XDS / Base UI)
        document.querySelectorAll('[data-base-ui-portal] [data-slot="xds-menu-content"] [data-slot="xds-menu-item"], [data-slot="xds-menu-content"] [role="menuitem"]').forEach((n) => {
            if (!out.includes(n)) out.push(n);
        });
        // Classic rweb (#layers Dropdown / sheetDialog)
        const layers = document.getElementById('layers');
        if (layers) {
            layers.querySelectorAll('[data-testid="Dropdown"] [role="menuitem"], [data-testid="sheetDialog"] [role="menuitem"], [role="menu"] [role="menuitem"]').forEach((n) => {
                if (!out.includes(n)) out.push(n);
            });
        }
        // Generic portal fallback
        if (out.length === 0) {
            document.querySelectorAll('[data-base-ui-portal] [role="menuitem"], [role="menu"] [role="menuitem"]').forEach((n) => {
                if (!n.closest('#xqb-root') && !out.includes(n)) out.push(n);
            });
        }
        return out;
    }

    function hasOpenMenuOrDialog() {
        return Boolean(
            document.querySelector(
                '[data-base-ui-portal] [data-slot="xds-menu-content"], ' +
                '[data-base-ui-portal] [role="dialog"][data-slot="xds-modal-surface"], ' +
                '#layers [data-testid="Dropdown"], ' +
                '#layers [role="menu"], ' +
                '#layers [data-testid="confirmationSheetDialog"]'
            )
        );
    }

    function hasOpenConfirmDialog() {
        return Boolean(
            document.querySelector(
                '[data-base-ui-portal] [role="dialog"][data-slot="xds-modal-surface"], ' +
                '#layers [data-testid="confirmationSheetDialog"]'
            )
        );
    }

    function findBlockMenuItemInPortals(expectedHandle) {
        const layers = document.getElementById('layers');
        if (layers?.querySelector('[data-testid="unblock"]')) {
            return { item: null, alreadyBlocked: true, mismatch: false, actionWord: '' };
        }

        const items = queryOpenMenuItems();
        let item = layers?.querySelector('[data-testid="block"]') || null;

        // 1. xweb language-agnostic icon match (`[data-icon="icon-block"]` / `use[href="#icon-block"]`)
        if (!item) {
            for (const cand of items) {
                if (cand.getAttribute('aria-disabled') === 'true') continue;
                if (hasSvgIconRef(cand, XWEB_BLOCK_ICON_SELECTOR, '#icon-block')) {
                    const txt = (cand.textContent || '').trim();
                    if (UNBLOCK_MENU_TEXT_RE.test(txt)) {
                        return { item: null, alreadyBlocked: true, mismatch: false, actionWord: '' };
                    }
                    item = cand;
                    break;
                }
            }
        }

        // 2. Global text-matcher fallback across all menu items
        if (!item) {
            for (const cand of items) {
                if (cand.getAttribute('aria-disabled') === 'true') continue;
                const txt = (cand.textContent || '').trim();
                if (!txt) continue;
                if (UNBLOCK_MENU_TEXT_RE.test(txt)) {
                    return { item: null, alreadyBlocked: true, mismatch: false, actionWord: '' };
                }
                if (BLOCK_MENU_TEXT_RE.test(txt)) {
                    item = cand;
                    break;
                }
            }
        }

        if (!item) return { item: null, alreadyBlocked: false, mismatch: false, actionWord: '' };

        // Anti-misblock invariant: if menu item shows an @handle, it MUST match expectedHandle
        const itemText = (item.textContent || '').trim();
        const mentionMatch = itemText.match(/@([A-Za-z0-9_]{1,20})/);
        if (expectedHandle && mentionMatch && mentionMatch[1].toLowerCase() !== expectedHandle.toLowerCase()) {
            return { item: null, alreadyBlocked: false, mismatch: true, actualHandle: mentionMatch[1], actionWord: '' };
        }

        const actionWord = mentionMatch ? normalizeActionWord(itemText.replace(mentionMatch[0], '')) : '';
        return { item, alreadyBlocked: false, mismatch: false, actionWord };
    }

    function findMuteMenuItemInPortals(expectedHandle) {
        const items = queryOpenMenuItems();
        let fallbackCand = null;
        for (const cand of items) {
            if (cand.getAttribute('aria-disabled') === 'true') continue;
            if (cand.getAttribute('data-testid') === 'block' || cand.getAttribute('data-testid') === 'unblock') continue;
            if (hasSvgIconRef(cand, XWEB_BLOCK_ICON_SELECTOR, '#icon-block')) continue;
            const txt = (cand.textContent || '').trim();
            if (!txt) continue;
            if (MUTE_CONVERSATION_RE.test(txt)) continue;
            if (UNMUTE_MENU_TEXT_RE.test(txt)) return { item: null, alreadyMuted: true };

            const iconMatch = hasSvgIconRef(cand, XWEB_MUTE_ICON_SELECTOR);
            const textMatch = MUTE_MENU_TEXT_RE.test(txt);
            if (iconMatch || textMatch) {
                const mentionMatch = txt.match(/@([A-Za-z0-9_]{1,20})/);
                if (expectedHandle && mentionMatch) {
                    if (mentionMatch[1].toLowerCase() !== expectedHandle.toLowerCase()) continue;
                    return { item: cand, alreadyMuted: false };
                }
                if (textMatch) return { item: cand, alreadyMuted: false };
                if (!fallbackCand) fallbackCand = cand;
            }
        }
        return { item: fallbackCand, alreadyMuted: false };
    }

    function findNotInterestedMenuItemInPortals() {
        for (const cand of queryOpenMenuItems()) {
            if (cand.getAttribute('aria-disabled') === 'true') continue;
            const txt = (cand.textContent || '').trim();
            if (txt && NOT_INTERESTED_MENU_TEXT_RE.test(txt)) return cand;
        }
        return null;
    }

    function findConfirmDialogAndButton(expectedHandle, expectedActionWord = '', isUnblock = false) {
        // 1. Classic rweb confirmation sheet
        const rwebBtn = document.querySelector('#layers [data-testid="confirmationSheetDialog"] [data-testid="confirmationSheetConfirm"]');
        if (rwebBtn) {
            return {
                dialog: rwebBtn.closest('[data-testid="confirmationSheetDialog"]'),
                button: rwebBtn,
            };
        }

        // 2. New xweb (XDS / Base UI) modal surface destructive confirm button (block mode)
        if (!isUnblock) {
            const xwebDestructive = document.querySelector(XWEB_CONFIRM_BTN_SELECTOR);
            if (xwebDestructive) {
                return {
                    dialog: xwebDestructive.closest('[role="dialog"], [data-slot="xds-modal-surface"]'),
                    button: xwebDestructive,
                };
            }
        }

        // 3. xweb fallback: match button in modal footer actions by exact/contained action word or block/unblock regex
        const modal = document.querySelector('[data-base-ui-portal] [role="dialog"][data-slot="xds-modal-surface"], [data-base-ui-portal] [role="dialog"]');
        if (modal) {
            const buttons = modal.querySelectorAll('[data-slot="xds-modal-footer-actions"] button, button[data-slot="xds-button"], button');
            for (const btn of buttons) {
                const btxt = (btn.textContent || '').trim();
                if (!btxt) continue;
                if (isUnblock) {
                    if (UNBLOCK_MENU_TEXT_RE.test(btxt)) {
                        return { dialog: modal, button: btn };
                    }
                    continue;
                }
                const normBtn = normalizeActionWord(btxt);
                if (expectedActionWord && normBtn.length >= 2 && (normBtn === expectedActionWord || expectedActionWord.includes(normBtn))) {
                    return { dialog: modal, button: btn };
                }
                if (BLOCK_MENU_TEXT_RE.test(btxt) && !UNBLOCK_MENU_TEXT_RE.test(btxt)) {
                    return { dialog: modal, button: btn };
                }
            }
        }

        // Handle-only diagnostic return when waiting for confirm dialog itself (confirm mode)
        if (expectedHandle === '__DIALOG_ONLY__') {
            const dlg = document.querySelector('#layers [data-testid="confirmationSheetDialog"], [data-base-ui-portal] [role="dialog"][data-slot="xds-modal-surface"]');
            if (dlg) return { dialog: dlg, button: null };
        }
        return null;
    }

    function tryClickNativeToastUndo() {
        // 1. Classic rweb toast
        const layers = document.getElementById('layers');
        if (layers) {
            for (const toastNode of layers.querySelectorAll('[data-testid="toast"]')) {
                for (const b of toastNode.querySelectorAll('button, [role="button"]')) {
                    if (UNDO_TOAST_BTN_RE.test((b.textContent || '').trim())) {
                        safeClick(b);
                        return true;
                    }
                }
            }
        }
        // 2. New xweb Sonner toast
        for (const toastNode of document.querySelectorAll('[data-sonner-toast]')) {
            for (const b of toastNode.querySelectorAll('button[data-slot="xds-button"], button')) {
                if (UNDO_TOAST_BTN_RE.test((b.textContent || '').trim())) {
                    safeClick(b);
                    return true;
                }
            }
        }
        return false;
    }

    async function closeAnyStrayMenu() {
        if (!hasOpenMenuOrDialog()) return;
        sendEscapeKey();
        await sleep(50);
        const mask = document.querySelector('#layers [data-testid="mask"], [data-base-ui-portal] [data-slot="xds-modal-backdrop"]');
        if (mask && hasOpenMenuOrDialog()) safeClick(mask);
        await sleep(50);
    }

    async function openNativeMenuWithFallback(triggerBtn, root) {
        // Phase 1: Standard click (opens both rweb & Base UI triggers without double-toggling)
        safeClick(triggerBtn);
        let firstItem = await waitForDomMatch(() => queryOpenMenuItems()[0] || null, 240, root);
        if (firstItem) return firstItem;

        // Phase 2: Pointer event sequence fallback (for pointerdown-driven menu triggers)
        if (triggerBtn.isConnected) {
            dispatchPointerOpen(triggerBtn);
            firstItem = await waitForDomMatch(() => queryOpenMenuItems()[0] || null, 180, root);
            if (!firstItem && triggerBtn.isConnected) {
                safeClick(triggerBtn);
                firstItem = await waitForDomMatch(() => queryOpenMenuItems()[0] || null, STEALTH_STEP_TIMEOUT_MS - 420, root);
            }
        }
        return firstItem;
    }

    async function runNativeMenuPipeline(triggerBtn, user, actionKind = 'block', stopAtConfirm = false) {
        if (!triggerBtn || !triggerBtn.isConnected) {
            return { ok: false, reason: 'no_trigger', message: t('errNoTrigger') };
        }

        const savedScrollY = window.scrollY;
        const savedScrollX = window.scrollX;
        const obsRoot = getPortalObservationRoot();

        await closeAnyStrayMenu();
        enableStealthLayers();

        const netPromise = (actionKind === 'block' || actionKind === 'mute') && !stopAtConfirm
            ? waitForNetworkMutation(actionKind, 'create', 2600)
            : null;

        try {
            // Step 1 & 2: Open native overflow menu and await menu items
            const firstItem = await openNativeMenuWithFallback(triggerBtn, obsRoot);
            if (!firstItem) {
                sendEscapeKey();
                return { ok: false, reason: 'menu_timeout', message: t('errMenuTimeout') };
            }

            // Step 3: Resolve target menu action with safety verification
            if (actionKind === 'not_interested') {
                const niItem = findNotInterestedMenuItemInPortals();
                if (!niItem) {
                    sendEscapeKey();
                    return { ok: false, reason: 'no_option', message: t('errNoNotInterested') };
                }
                pulseSuppressNativeToast(1800);
                safeClick(niItem);
                await waitForElementGone(() => queryOpenMenuItems().length > 0, 340);
                return { ok: true, channel: 'stealth' };
            }

            if (actionKind === 'mute') {
                const foundMute = findMuteMenuItemInPortals(user.handle);
                if (foundMute.alreadyMuted) {
                    sendEscapeKey();
                    return { ok: false, reason: 'already_muted', message: t('errAlreadyMuted', { h: user.handle }) };
                }
                if (!foundMute.item) {
                    sendEscapeKey();
                    return { ok: false, reason: 'no_option', message: t('errNoMuteOption') };
                }
                pulseSuppressNativeToast(2400);
                safeClick(foundMute.item);
                await waitForElementGone(() => queryOpenMenuItems().length > 0, 360);
                disableStealthLayers();
                const netRes = netPromise ? await Promise.race([netPromise, sleep(420).then(() => null)]) : null;
                if (netRes && netRes.status === 429) {
                    return { ok: false, reason: 'rate_limit', message: t('errRateLimit') };
                }
                return { ok: true, channel: 'stealth', serverUser: netRes?.user || null };
            }

            // actionKind === 'block'
            const foundBlock = findBlockMenuItemInPortals(user.handle);
            if (foundBlock.alreadyBlocked) {
                sendEscapeKey();
                return { ok: false, reason: 'already_blocked', message: t('errAlreadyBlocked', { h: user.handle }) };
            }
            if (foundBlock.mismatch) {
                sendEscapeKey();
                return {
                    ok: false,
                    reason: 'handle_mismatch',
                    message: t('errHandleMismatch', { actual: foundBlock.actualHandle, expected: user.handle }),
                };
            }
            if (!foundBlock.item) {
                sendEscapeKey();
                return { ok: false, reason: 'no_block_option', message: t('errNoBlockOption') };
            }

            // Confirm Mode: reveal X's official red confirmation sheet for manual approval
            if (stopAtConfirm) {
                safeClick(foundBlock.item);
                const match = await waitForDomMatch(
                    () => findConfirmDialogAndButton(user.handle, foundBlock.actionWord) || findConfirmDialogAndButton('__DIALOG_ONLY__'),
                    STEALTH_STEP_TIMEOUT_MS,
                    obsRoot
                );
                disableStealthLayers();
                if (match?.button) {
                    match.button.addEventListener('click', () => {
                        const entry = recordBlockSuccess(user, 'block', 'confirm');
                        undoStack.push({ entry, affectedNodes: [], undone: false, toast: null });
                        if (undoStack.length > MAX_UNDO_STACK) undoStack.shift();
                        if (config.cascadeHideSameUser && user.handle && user.source !== 'profile') {
                            setTimeout(() => {
                                const extra = collectSameUserTweetCells(user.handle, null);
                                if (extra.length > 0) hideNodesSmoothly(extra);
                            }, 140);
                        }
                    }, { once: true });
                }
                return { ok: true, channel: 'confirm', awaitingUserConfirm: true };
            }

            // Default Stealth Mode: click native Block -> verify confirmation modal -> click Confirm
            safeClick(foundBlock.item);

            const match = await waitForDomMatch(
                () => findConfirmDialogAndButton(user.handle, foundBlock.actionWord),
                STEALTH_STEP_TIMEOUT_MS,
                obsRoot
            );
            if (!match || !match.button) {
                sendEscapeKey();
                return { ok: false, reason: 'confirm_timeout', message: t('errConfirmTimeout') };
            }

            // Dual safety verification of confirmation dialog heading & handle
            const dialog = match.dialog;
            const headingNode = dialog?.querySelector('h1, h2, [role="heading"]');
            const dialogHeading = (headingNode?.textContent || dialog?.textContent || '').slice(0, 160);
            if (dialogHeading) {
                const mentions = dialogHeading.match(/@([A-Za-z0-9_]{1,20})/g) || [];
                if (user.handle && mentions.length > 0 && !mentions.some((m) => m.slice(1).toLowerCase() === user.handle.toLowerCase())) {
                    sendEscapeKey();
                    return { ok: false, reason: 'dialog_safety_abort', message: t('errDialogSafety') };
                }
                if (DANGEROUS_DIALOG_RE.test(dialogHeading) && !BLOCK_MENU_TEXT_RE.test(dialogHeading)) {
                    sendEscapeKey();
                    return { ok: false, reason: 'dialog_safety_abort', message: t('errDialogSafety') };
                }
            }

            pulseSuppressNativeToast(2600);
            safeClick(match.button);

            await waitForElementGone(hasOpenConfirmDialog, 520);
            disableStealthLayers();

            const netRes = netPromise ? await Promise.race([netPromise, sleep(280).then(() => null)]) : null;
            if (netRes && !netRes.ok) {
                if (netRes.status === 429) {
                    return { ok: false, reason: 'rate_limit', message: t('errRateLimit') };
                }
                return { ok: false, reason: 'server_reject', message: t('errServerReject', { s: netRes.status }) };
            }

            return {
                ok: true,
                channel: 'stealth',
                serverUser: netRes?.user || null,
                pendingNetPromise: netRes ? null : netPromise,
            };
        } catch (err) {
            sendEscapeKey();
            return { ok: false, reason: 'exception', message: err?.message || t('errUnknown') };
        } finally {
            disableStealthLayers();
            requestAnimationFrame(() => {
                if (Math.abs(window.scrollY - savedScrollY) > 2 && Math.abs(window.scrollY - savedScrollY) < 260) {
                    window.scrollTo(savedScrollX, savedScrollY);
                }
            });
        }
    }

    /* =========================================================================
     * 7. Unified Block / Mute / Undo Orchestrator & Serialized Pacing Queue
     * ========================================================================= */

    function getTweetCellWrapper(article) {
        if (!article) return null;
        return article.closest('[data-testid="cellInnerDiv"]')
            || article.closest('li[data-index]')
            || article.closest('[data-href]')
            || article;
    }

    function hideNodesSmoothly(nodes) {
        for (const n of nodes) {
            if (!n || !n.isConnected) continue;
            n.classList.remove('xqb-card-pending', 'xqb-card-restored');
            n.classList.add('xqb-card-exiting');
            setTimeout(() => {
                if (!n.isConnected) return;
                if (n.classList.contains('xqb-card-exiting')) {
                    n.classList.remove('xqb-card-exiting');
                    n.classList.add('xqb-card-dismissed');
                }
            }, 170);
        }
    }

    function restoreNodesSmoothly(nodes) {
        for (const n of nodes) {
            if (!n || !n.isConnected) continue;
            n.classList.remove('xqb-card-pending', 'xqb-card-exiting', 'xqb-card-dismissed');
            n.classList.add('xqb-card-restored');
            setTimeout(() => {
                if (n.isConnected) n.classList.remove('xqb-card-restored');
            }, 260);
        }
    }

    function collectSameUserTweetCells(targetHandle, excludeArticle = null) {
        const k = handleKey(targetHandle);
        if (!k) return [];
        const out = [];
        for (const art of findAllTweetArticles(document)) {
            if (art === excludeArticle) continue;
            const info = extractTweetAuthorInfo(art);
            if (info && handleKey(info.handle) === k) {
                const cell = getTweetCellWrapper(art);
                if (cell && !cell.classList.contains('xqb-card-dismissed')) out.push(cell);
            }
        }
        return out;
    }

    function recordBlockSuccess(user, actionKind, channel) {
        const today = getTodayKey();
        if (stats.day !== today) {
            stats.day = today;
            stats.todayBlocks = 0;
            stats.todayMutes = 0;
        }

        if (actionKind === 'block') {
            stats.todayBlocks++;
            stats.totalBlocks++;
            if (user.handle) sessionBlockedHandles.add(user.handle.toLowerCase());
        } else if (actionKind === 'mute') {
            stats.todayMutes++;
            stats.totalMutes++;
            if (user.handle) sessionMutedHandles.add(user.handle.toLowerCase());
        }

        if (channel === 'stealth') stats.stealthOk++;
        else if (channel === 'api') stats.apiOk++;
        else if (channel === 'confirm') stats.confirmOk++;
        persistStats();

        const entry = {
            id: `h_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            handle: user.handle || '',
            userId: user.userId || '',
            name: user.name || user.handle || user.userId || '',
            avatar: user.avatar || '',
            action: actionKind === 'mute' ? 'mute' : 'block',
            channel,
            status: 'active',
            snippet: config.recordSnippet ? (user.snippet || '') : '',
            source: user.source || 'tweet',
            ts: Date.now(),
        };

        if (actionKind === 'block' || actionKind === 'mute') {
            historyList.unshift(entry);
            if (historyList.length > MAX_HISTORY) historyList.length = MAX_HISTORY;
            persistHistory();
        }

        updateDockStatus();
        renderHistoryUI();
        return entry;
    }

    function enqueueSerialTask(taskFn) {
        return new Promise((resolve) => {
            actionQueue.push({ taskFn, resolve });
            updateDockStatus();
            if (!isQueueRunning) drainActionQueue();
        });
    }

    async function drainActionQueue() {
        if (isQueueRunning) return;
        isQueueRunning = true;
        updateDockStatus();

        try {
            while (actionQueue.length > 0) {
                const coolingMs = rateLimitUntil - Date.now();
                if (coolingMs > 0) {
                    const item = actionQueue.shift();
                    item.resolve({
                        ok: false,
                        reason: 'rate_limit',
                        message: t('errCooldown', { s: Math.ceil(coolingMs / 1000) }),
                    });
                    continue;
                }

                const sinceLast = Date.now() - lastActionFinishedAt;
                const minGap = getPacingDelayMs();
                if (lastActionFinishedAt > 0 && sinceLast < minGap) {
                    await sleep(minGap - sinceLast);
                }

                const { taskFn, resolve } = actionQueue.shift();
                let res;
                try {
                    res = await taskFn();
                } catch (err) {
                    res = { ok: false, reason: 'exception', message: err?.message || t('errUnknown') };
                }
                lastActionFinishedAt = Date.now();
                resolve(res);
                updateDockStatus();
            }
        } finally {
            isQueueRunning = false;
            updateDockStatus();
        }
    }

    async function undoHistoryEntry(entry, affectedNodes = []) {
        if (!entry) return false;
        if (entry.status === 'undone') {
            showToast(t('msgAlreadyUndone', { h: entry.handle }), { tone: 'warn', duration: 1600 });
            return false;
        }

        const label = entry.handle ? `@${entry.handle}` : (entry.name || entry.userId);
        const verb = entry.action === 'mute' ? t('verbMute') : t('verbBlock');
        const toast = showToast(t('msgUndoing', { verb, label }), {
            tone: 'normal',
            duration: 3000,
        });

        let ok = false;
        let usedNativeChannel = false;

        // 1. Click X's live native Undo button (rweb toast or xweb Sonner toast)
        if (Date.now() - entry.ts < 4200 && tryClickNativeToastUndo()) {
            ok = true;
            usedNativeChannel = true;
        }

        // 2. If currently viewing that user's profile page, run stealth native unblock (rweb & xweb)
        if (!ok && entry.action === 'block' && entry.handle) {
            const pathHandle = normalizeHandle((location.pathname || '').split('/')[1] || '');
            if (pathHandle && pathHandle.toLowerCase() === entry.handle.toLowerCase()) {
                const unblockBtn = document.querySelector('[data-testid="placementTracking"] button[data-testid$="-unblock"]')
                    || Array.from(document.querySelectorAll('main [class*="--profile-avatar-size:"] button[data-slot="xds-button"]'))
                        .find((b) => !b.classList.contains('xqb-btn') && PROFILE_BLOCKED_BTN_RE.test((b.textContent || '').trim()));
                if (unblockBtn) {
                    enableStealthLayers();
                    try {
                        safeClick(unblockBtn);
                        const match = await waitForDomMatch(
                            () => findConfirmDialogAndButton(entry.handle, '', true),
                            STEALTH_STEP_TIMEOUT_MS,
                            getPortalObservationRoot()
                        );
                        if (match?.button) {
                            safeClick(match.button);
                            await waitForElementGone(hasOpenConfirmDialog, 460);
                            ok = true;
                            usedNativeChannel = true;
                        }
                    } finally {
                        disableStealthLayers();
                    }
                }
            }
        }

        // 3. Fallback to official REST destroy endpoint
        if (!ok) {
            const apiRes = entry.action === 'mute'
                ? await apiUnmuteUser(entry)
                : await apiUnblockUser(entry);
            ok = apiRes.ok;
            if (!ok) {
                if (toast) toast.close();
                showToast(t('msgUndoFail', { msg: apiRes.message }), {
                    tone: 'error',
                    duration: 4200,
                    actionLabel: entry.handle ? t('btnOpenProfileUnblock') : '',
                    actionHref: entry.handle ? `https://x.com/${encodeURIComponent(entry.handle)}` : '',
                });
                return false;
            }
        }

        entry.status = 'undone';
        stats.totalUndos++;
        if (entry.handle) {
            if (entry.action === 'mute') sessionMutedHandles.delete(entry.handle.toLowerCase());
            else sessionBlockedHandles.delete(entry.handle.toLowerCase());
        }
        persistHistory();
        persistStats();

        if (affectedNodes.length > 0) restoreNodesSmoothly(affectedNodes);

        if (toast) {
            const verbDone = entry.action === 'mute' ? t('verbUnmuted') : t('verbUnblocked');
            toast.setText(
                usedNativeChannel
                    ? t('msgUndoNativeOk', { label })
                    : t('msgUndoApiOk', { verbDone, label }),
                'success'
            );
        }
        updateDockStatus();
        renderHistoryUI();
        return true;
    }

    async function undoLatestAction() {
        for (let i = undoStack.length - 1; i >= 0; i--) {
            const rec = undoStack[i];
            if (rec && !rec.undone && rec.entry && rec.entry.status !== 'undone') {
                rec.undone = true;
                if (rec.toast) rec.toast.close();
                return undoHistoryEntry(rec.entry, rec.affectedNodes || []);
            }
        }
        const firstActive = historyList.find((h) => h.status === 'active');
        if (firstActive) return undoHistoryEntry(firstActive, []);
        showToast(t('msgNoUndo'), { tone: 'warn', duration: 1600 });
        return false;
    }

    async function executeQuickAction(opts) {
        const {
            user,
            actionKind = 'block',
            triggerBtn = null,
            actionBtnEl = null,
            cardNode = null,
            forceBypassGuard = false,
            forceConfirmPopup = false,
        } = opts;

        if (!user || (!user.handle && !user.userId)) {
            showToast(t('errNoAuthor'), { tone: 'warn', duration: 2000 });
            return;
        }

        // Invariant 1: Never block self
        if (isSelfUser(user.handle, user.userId)) {
            showToast(t('errSelfBlock'), { tone: 'warn', duration: 2000 });
            return;
        }

        // Invariant 2: Respect whitelist
        if (actionKind !== 'not_interested' && isWhitelisted(user.handle)) {
            showToast(t('errWhitelisted', { h: user.handle }), { tone: 'warn', duration: 2400 });
            return;
        }

        // Invariant 3: Following anti-misclick confirmation guard (Shift+Click bypasses)
        if (
            actionKind !== 'not_interested' &&
            config.protectFollowing &&
            user.following &&
            !forceBypassGuard &&
            !forceConfirmPopup &&
            config.engineMode !== 'confirm'
        ) {
            const approved = await showFollowingGuardConfirm(user, actionKind);
            if (!approved) return;
        }

        const key = handleKey(user.handle) || `uid:${user.userId}`;
        if (inFlightHandles.has(key)) return;
        inFlightHandles.add(key);

        const primaryCell = cardNode ? (cardNode.tagName === 'ARTICLE' ? getTweetCellWrapper(cardNode) : cardNode) : null;
        const affectedNodes = [];
        if (primaryCell && user.source !== 'profile' && user.source !== 'hovercard') {
            affectedNodes.push(primaryCell);
        }

        if (actionBtnEl) actionBtnEl.classList.add('is-busy');
        if (primaryCell && config.engineMode !== 'confirm' && !forceConfirmPopup) {
            primaryCell.classList.add('xqb-card-pending');
        }

        const stopAtConfirm = forceConfirmPopup || (actionKind === 'block' && config.engineMode === 'confirm');
        const label = user.handle ? `@${user.handle}` : user.name;
        const verbCap = actionKind === 'mute' ? t('verbMuteCap') : (actionKind === 'not_interested' ? t('verbNotInterested') : t('verbBlockCap'));

        const result = await enqueueSerialTask(async () => {
            if (actionKind === 'not_interested') {
                return runNativeMenuPipeline(triggerBtn, user, 'not_interested', false);
            }

            if (!triggerBtn || !triggerBtn.isConnected) {
                const apiRes = actionKind === 'mute' ? await apiMuteUser(user) : await apiBlockUser(user);
                return apiRes.ok ? { ok: true, channel: 'api', serverUser: apiRes.data } : apiRes;
            }

            if (config.engineMode === 'api' && !stopAtConfirm) {
                const apiRes = actionKind === 'mute' ? await apiMuteUser(user) : await apiBlockUser(user);
                if (apiRes.ok) return { ok: true, channel: 'api', serverUser: apiRes.data };
                if (apiRes.reason === 'rate_limit' || apiRes.reason === 'unauth') return apiRes;
                return runNativeMenuPipeline(triggerBtn, user, actionKind, false);
            }

            const nativeRes = await runNativeMenuPipeline(triggerBtn, user, actionKind, stopAtConfirm);
            if (nativeRes.ok) return nativeRes;

            if (!stopAtConfirm && (nativeRes.reason === 'menu_timeout' || nativeRes.reason === 'confirm_timeout')) {
                const apiRes = actionKind === 'mute' ? await apiMuteUser(user) : await apiBlockUser(user);
                if (apiRes.ok) return { ok: true, channel: 'api', serverUser: apiRes.data };
            }
            return nativeRes;
        });

        inFlightHandles.delete(key);
        if (actionBtnEl && actionBtnEl.isConnected) actionBtnEl.classList.remove('is-busy');

        if (result.awaitingUserConfirm) return;

        if (!result.ok) {
            if (primaryCell) primaryCell.classList.remove('xqb-card-pending');
            const tone = (result.reason === 'already_blocked' || result.reason === 'already_muted') ? 'warn' : 'error';
            const offerProfileLink = (!triggerBtn && user.handle && result.reason !== 'already_blocked' && result.reason !== 'already_muted');
            showToast(t('msgActionFailed', { verb: verbCap, msg: result.message || t('errUnknown') }), {
                tone,
                duration: offerProfileLink ? 4200 : 2800,
                actionLabel: offerProfileLink ? t('btnOpenProfileUnblock') : '',
                actionHref: offerProfileLink ? `https://x.com/${encodeURIComponent(user.handle)}` : '',
            });
            return;
        }

        if (result.serverUser) {
            if (result.serverUser.id_str || result.serverUser.userId) {
                user.userId = String(result.serverUser.id_str || result.serverUser.userId);
            }
            if (result.serverUser.name) user.name = result.serverUser.name;
            if (result.serverUser.avatar || result.serverUser.profile_image_url_https) {
                user.avatar = result.serverUser.avatar || result.serverUser.profile_image_url_https;
            }
        }

        if (config.cascadeHideSameUser && (actionKind === 'block' || actionKind === 'mute') && user.handle && user.source !== 'profile') {
            for (const c of collectSameUserTweetCells(user.handle, cardNode)) {
                if (!affectedNodes.includes(c)) affectedNodes.push(c);
            }
        }

        if (affectedNodes.length > 0) hideNodesSmoothly(affectedNodes);

        if (actionKind === 'not_interested') {
            showToast(t('msgNotInterestedOk'), { tone: 'success', duration: 2000 });
            return;
        }

        const entry = recordBlockSuccess(user, actionKind, result.channel || 'stealth');

        if (result.pendingNetPromise) {
            result.pendingNetPromise.then((netEvt) => {
                if (!netEvt) return;
                if (netEvt.user?.userId && !entry.userId) {
                    entry.userId = netEvt.user.userId;
                    if (!entry.avatar && netEvt.user.avatar) entry.avatar = netEvt.user.avatar;
                    persistHistory();
                }
                if (netEvt.status === 429) {
                    showToast(t('msgRateLimitHit'), { tone: 'error', duration: 3500 });
                }
            }).catch(() => {});
        }

        const undoRecord = { entry, affectedNodes, undone: false, toast: null };
        undoStack.push(undoRecord);
        if (undoStack.length > MAX_UNDO_STACK) undoStack.shift();

        const extra = affectedNodes.length > 1 ? t('msgCascadeExtra', { n: affectedNodes.length }) : '';
        const ch = result.channel === 'api' ? t('chApi') : t('chStealth');
        const verbDone = actionKind === 'mute' ? t('verbMuted') : t('verbBlocked');
        undoRecord.toast = showToast(t('msgActionOk', { verbDone, label, ch, extra }), {
            tone: 'success',
            duration: UNDO_WINDOW_MS,
            onUndo: () => {
                if (undoRecord.undone) return;
                undoRecord.undone = true;
                undoHistoryEntry(entry, affectedNodes);
            },
        });
    }

    /* =========================================================================
     * 8. Dual-Stack Pixel-Matched Button Injector (xweb XDS + rweb)
     * ========================================================================= */

    function stopAllEvent(e) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
    }

    function buildQuickActionButton(kind, onTrigger, onContextMute = null) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `xqb-btn xqb-btn-${kind}`;

        const blockIconName = config.iconStyle === 'userX' ? 'userBlock' : 'blockNative';
        const iconName = kind === 'mute'
            ? 'muteNative'
            : (kind === 'not_interested' ? 'notInterestedNative' : blockIconName);

        btn.appendChild(el('span', { className: 'xqb-btn-icon' }, [svgIcon(iconName, 17, 1.95)]));
        btn.appendChild(el('span', { className: 'xqb-btn-spin' }, [svgIcon('spinner', 16, 2.2)]));

        btn.addEventListener('pointerdown', stopAllEvent, true);
        btn.addEventListener('mousedown', stopAllEvent, true);
        btn.addEventListener('click', (e) => {
            stopAllEvent(e);
            onTrigger(e, btn);
        });

        if (kind === 'block' && typeof onContextMute === 'function') {
            btn.addEventListener('contextmenu', (e) => {
                if (!config.rightClickMute) return;
                stopAllEvent(e);
                onContextMute(e, btn);
            });
        }
        return btn;
    }

    function findAllTweetArticles(scope = document) {
        const result = [];
        const seen = new Set();

        const consider = (art) => {
            if (!art || seen.has(art)) return;
            // On classic rweb, skip non-tweet <article> nodes such as notifications
            const tid = art.getAttribute('data-testid');
            if (tid && tid !== 'tweet') return;
            // Skip quoted tweets embedded inside xweb [data-slot="embedded-tweet-frame"]
            if (art.closest(XWEB_QUOTE_FRAME_SELECTOR)) return;
            // In xweb, a post can wrap an inner <article> inside an outer <article>; always anchor on the outermost one
            if (art.parentElement?.closest('article')) return;
            seen.add(art);
            result.push(art);
        };

        if (scope.matches?.('article')) consider(scope);
        scope.querySelectorAll?.('article[data-testid="tweet"], article').forEach(consider);
        return result;
    }

    function findOuterCaret(article) {
        if (!article) return null;

        // 1. Classic rweb [data-testid="caret"]
        for (const c of article.querySelectorAll('button[data-testid="caret"], [data-testid="caret"]')) {
            if (isInsideQuoteFrame(c, article)) continue;
            return c;
        }

        // 2. New xweb: header button containing horizontal three-dots sprite (`icon-more-dots-hor`)
        let fallbackMore = null;
        for (const btn of article.querySelectorAll('button[data-slot="xds-menu-trigger"], button')) {
            if (btn.classList.contains('xqb-btn') || btn.closest('.xqb-slot')) continue;
            if (isInsideQuoteFrame(btn, article)) continue;
            if (hasSvgIconRef(btn, XWEB_MORE_ICON_SELECTOR, '#icon-more-dots-hor')) {
                if (!btn.closest('[role="group"]')) return btn;
                if (!fallbackMore) fallbackMore = btn;
            }
        }
        if (fallbackMore) return fallbackMore;

        // 3. xweb fallback: top-header menu trigger (excluding bottom action bar, Grok, and chevron dropdowns)
        for (const btn of article.querySelectorAll('button[data-slot="xds-menu-trigger"], button[aria-haspopup="menu"]')) {
            if (btn.classList.contains('xqb-btn') || btn.closest('.xqb-slot')) continue;
            if (isInsideQuoteFrame(btn, article)) continue;
            if (btn.closest('[role="group"]')) continue;
            if (btn.querySelector('[data-icon="icon-chevron-down-sm"], [data-icon="icon-logo-grok"], use[href="#icon-logo-grok"]')) continue;
            return btn;
        }

        return null;
    }

    function findFlexRowHostForButton(targetBtn, boundaryNode) {
        let slot = targetBtn;
        let cur = targetBtn.parentElement;
        for (let depth = 0; depth < 5 && cur && cur !== boundaryNode && cur !== document.body; depth++) {
            const cs = window.getComputedStyle(cur);
            if ((cs.display === 'flex' || cs.display === 'inline-flex') && cs.flexDirection === 'row') {
                return { row: cur, beforeSlot: slot };
            }
            slot = cur;
            cur = cur.parentElement;
        }
        return { row: targetBtn.parentElement, beforeSlot: targetBtn };
    }

    function refreshTweetButtonTooltip(wrap, article) {
        const user = extractTweetAuthorInfo(article);
        const blockBtn = wrap.querySelector('.xqb-btn-block');
        if (!blockBtn) return;
        if (!user || !user.handle) {
            blockBtn.title = t('tipBlockGeneric');
            blockBtn.setAttribute('aria-label', t('tipBlockGeneric'));
            return;
        }
        const followTag = user.following ? t('tipFollowTag') : '';
        const modeHint = config.engineMode === 'confirm' ? t('tipModeConfirm') : t('tipModeInstant');
        const rightHint = config.rightClickMute ? t('tipRightMute') : '';
        blockBtn.title = `${modeHint} @${user.handle}${followTag}${rightHint}${t('tipHotkeys')}`;
        blockBtn.setAttribute('aria-label', t('lblBlockUser', { h: user.handle }));
    }

    function decorateTweetArticle(article) {
        if (!article || !article.isConnected) return;
        if (!config.enabled || !config.mountTweets) return;
        if (article.closest(XWEB_QUOTE_FRAME_SELECTOR)) return;
        if (article.parentElement?.closest('article')) return;

        const caret = findOuterCaret(article);
        const existingWrap = article.querySelector('.xqb-slot-tweet');
        if (!caret) return;

        const user = extractTweetAuthorInfo(article);

        if (user?.handle && config.cascadeHideSameUser) {
            const hk = user.handle.toLowerCase();
            if (sessionBlockedHandles.has(hk) || sessionMutedHandles.has(hk)) {
                const cell = getTweetCellWrapper(article);
                if (cell && !cell.classList.contains('xqb-card-dismissed')) {
                    cell.classList.add('xqb-card-dismissed');
                }
            }
        }

        // Never mount on own posts or whitelisted accounts (also cleans up recycled virtualized nodes)
        if (user && (isSelfUser(user.handle, user.userId) || isWhitelisted(user.handle))) {
            if (existingWrap) existingWrap.remove();
            return;
        }

        const curLang = resolveUiLocale();
        if (existingWrap) {
            if (
                existingWrap.dataset.xqbSec !== config.secondaryButton ||
                existingWrap.dataset.xqbIcon !== config.iconStyle ||
                existingWrap.dataset.xqbLang !== curLang
            ) {
                existingWrap.remove();
            } else {
                return;
            }
        }

        const { row, beforeSlot } = findFlexRowHostForButton(caret, article);
        if (!row) return;

        const wrap = el('div', {
            className: 'xqb-slot xqb-slot-tweet',
            dataset: { xqbInjected: '1', xqbSec: config.secondaryButton, xqbIcon: config.iconStyle, xqbLang: curLang },
        });

        if (config.secondaryButton === 'mute') {
            const muteBtn = buildQuickActionButton('mute', (e, btn) => {
                executeQuickAction({
                    user: extractTweetAuthorInfo(article),
                    actionKind: 'mute',
                    triggerBtn: findOuterCaret(article),
                    actionBtnEl: btn,
                    cardNode: article,
                    forceBypassGuard: e.shiftKey,
                });
            });
            muteBtn.title = t('tipMuteBtn');
            muteBtn.setAttribute('aria-label', t('lblMuteUser'));
            wrap.appendChild(muteBtn);
        } else if (config.secondaryButton === 'not_interested') {
            const niBtn = buildQuickActionButton('not_interested', (_e, btn) => {
                executeQuickAction({
                    user: extractTweetAuthorInfo(article),
                    actionKind: 'not_interested',
                    triggerBtn: findOuterCaret(article),
                    actionBtnEl: btn,
                    cardNode: article,
                });
            });
            niBtn.title = t('tipNotInterestedBtn');
            niBtn.setAttribute('aria-label', t('lblNotInterested'));
            wrap.appendChild(niBtn);
        }

        const blockBtn = buildQuickActionButton(
            'block',
            (e, btn) => {
                executeQuickAction({
                    user: extractTweetAuthorInfo(article),
                    actionKind: 'block',
                    triggerBtn: findOuterCaret(article),
                    actionBtnEl: btn,
                    cardNode: article,
                    forceBypassGuard: e.shiftKey,
                    forceConfirmPopup: e.altKey,
                });
            },
            (e, btn) => {
                executeQuickAction({
                    user: extractTweetAuthorInfo(article),
                    actionKind: 'mute',
                    triggerBtn: findOuterCaret(article),
                    actionBtnEl: btn,
                    cardNode: article,
                    forceBypassGuard: e.shiftKey,
                });
            }
        );

        wrap.appendChild(blockBtn);
        wrap.addEventListener('pointerenter', () => refreshTweetButtonTooltip(wrap, article));
        refreshTweetButtonTooltip(wrap, article);

        if (!article.dataset.xqbHoverBound) {
            article.dataset.xqbHoverBound = '1';
            article.addEventListener('pointerenter', () => { lastHoveredTweet = article; }, { passive: true });
        }

        try {
            if (beforeSlot && beforeSlot.parentElement === row) row.insertBefore(wrap, beforeSlot);
            else row.appendChild(wrap);
        } catch (_) {}
    }

    function findProfileMoreButton() {
        // 1. Classic rweb profile overflow button
        const rwebMore = document.querySelector('[data-testid="userActions"]');
        if (rwebMore) return rwebMore;

        // 2. New xweb profile header overflow button
        const xwebHeader = document.querySelector('main [class*="--profile-avatar-size:"]');
        if (xwebHeader) {
            for (const btn of xwebHeader.querySelectorAll('button[data-slot="xds-menu-trigger"], button')) {
                if (btn.classList.contains('xqb-btn') || btn.closest('.xqb-slot')) continue;
                if (hasSvgIconRef(btn, XWEB_MORE_ICON_SELECTOR, '#icon-more-dots-hor')) return btn;
            }
        }
        return null;
    }

    function decorateProfileHeader() {
        const userActions = findProfileMoreButton();
        if (!userActions) return;

        const hostScope = userActions.closest('main [class*="--profile-avatar-size:"]') || userActions.parentElement;
        const existing = hostScope?.querySelector('.xqb-slot-profile');
        if (!config.enabled || !config.mountProfile) {
            if (existing) existing.remove();
            return;
        }

        const user = extractProfileHeaderInfo();
        if (!user || isSelfUser(user.handle, user.userId) || isWhitelisted(user.handle)) {
            if (existing) existing.remove();
            return;
        }

        const profileAlreadyBlocked = Boolean(
            document.querySelector('[data-testid="placementTracking"] button[data-testid$="-unblock"]')
            || (hostScope && Array.from(hostScope.querySelectorAll('button[data-slot="xds-button"]')).some(
                (b) => !b.classList.contains('xqb-btn') && PROFILE_BLOCKED_BTN_RE.test((b.textContent || '').trim())
            ))
        );
        if (profileAlreadyBlocked) {
            if (existing) existing.remove();
            return;
        }

        const curLang = resolveUiLocale();
        if (existing) {
            if (
                existing.dataset.xqbHandle === user.handle.toLowerCase() &&
                existing.dataset.xqbIcon === config.iconStyle &&
                existing.dataset.xqbLang === curLang
            ) return;
            existing.remove();
        }

        const { row, beforeSlot } = findFlexRowHostForButton(userActions, hostScope);
        if (!row) return;

        const wrap = el('div', {
            className: isXwebStack() ? 'xqb-slot xqb-slot-profile xqb-slot-profile-xweb' : 'xqb-slot xqb-slot-profile',
            dataset: { xqbInjected: '1', xqbHandle: user.handle.toLowerCase(), xqbIcon: config.iconStyle, xqbLang: curLang },
        });

        const btn = buildQuickActionButton(
            'block',
            (e, b) => {
                executeQuickAction({
                    user: extractProfileHeaderInfo(),
                    actionKind: 'block',
                    triggerBtn: findProfileMoreButton(),
                    actionBtnEl: b,
                    cardNode: null,
                    forceBypassGuard: e.shiftKey,
                    forceConfirmPopup: e.altKey,
                });
            },
            (e, b) => {
                executeQuickAction({
                    user: extractProfileHeaderInfo(),
                    actionKind: 'mute',
                    triggerBtn: findProfileMoreButton(),
                    actionBtnEl: b,
                    cardNode: null,
                    forceBypassGuard: e.shiftKey,
                });
            }
        );
        btn.classList.add('xqb-btn-profile-pill');
        btn.title = `${t('tipProfileBtn', { h: user.handle })}${config.rightClickMute ? t('tipRightMuteInline') : ''}`;
        btn.setAttribute('aria-label', t('lblBlockUser', { h: user.handle }));
        wrap.appendChild(btn);

        try {
            if (beforeSlot && beforeSlot.parentElement === row) row.insertBefore(wrap, beforeSlot);
            else row.appendChild(wrap);
        } catch (_) {}
    }

    function findAllUserCells(scope = document) {
        const cells = new Set();
        const addIfValid = (node) => {
            if (!node || node.querySelector('article') || node.closest('article')) return;
            cells.add(node);
        };
        if (scope.matches?.('[data-testid="UserCell"]')) addIfValid(scope);
        scope.querySelectorAll?.('[data-testid="UserCell"]').forEach(addIfValid);
        // New xweb Who to Follow / Relevant People / Follow List rows
        safeQueryAll(scope, '[data-who-to-follow] [data-href], section:has(> div > [data-href] .x-avatar) [data-href], li[data-index] [data-href]:has(.x-avatar)').forEach((node) => {
            const dh = node.getAttribute('data-href') || '';
            if (/^\/[A-Za-z0-9_]{1,20}\/?$/.test(dh)) addIfValid(node);
        });
        return Array.from(cells);
    }

    function findFollowButtonInContainer(container) {
        const rwebBtn = container.querySelector('button[data-testid$="-follow"], button[data-testid$="-unfollow"], button[data-testid$="-pending"]');
        if (rwebBtn) return rwebBtn;
        // New xweb: rightmost primary/outline XDS button (not our own button, not overflow trigger)
        const xdsBtns = Array.from(container.querySelectorAll('button[data-slot="xds-button"]')).filter(
            (b) => !b.classList.contains('xqb-btn') && !b.closest('.xqb-slot') && !hasSvgIconRef(b, XWEB_MORE_ICON_SELECTOR, '#icon-more-dots-hor')
        );
        return xdsBtns[xdsBtns.length - 1] || null;
    }

    function decorateUserCell(cell) {
        if (!cell || !cell.isConnected) return;
        const existing = cell.querySelector('.xqb-slot-usercell');
        if (!config.enabled || !config.mountUserCells) {
            if (existing) existing.remove();
            return;
        }

        const user = extractUserCellInfo(cell);
        if (!user || isSelfUser(user.handle, user.userId) || isWhitelisted(user.handle)) {
            if (existing) existing.remove();
            return;
        }
        if (
            cell.querySelector('button[data-testid$="-unblock"]')
            || Array.from(cell.querySelectorAll('button[data-slot="xds-button"]')).some((b) => !b.classList.contains('xqb-btn') && PROFILE_BLOCKED_BTN_RE.test((b.textContent || '').trim()))
        ) {
            if (existing) existing.remove();
            return;
        }
        const curLang = resolveUiLocale();
        if (existing) {
            if (existing.dataset.xqbIcon === config.iconStyle && existing.dataset.xqbLang === curLang) return;
            existing.remove();
        }

        const followBtn = findFollowButtonInContainer(cell);
        if (!followBtn) return;

        const { row, beforeSlot } = findFlexRowHostForButton(followBtn, cell);
        if (!row) return;

        const wrap = el('div', {
            className: 'xqb-slot xqb-slot-usercell',
            dataset: { xqbInjected: '1', xqbIcon: config.iconStyle, xqbLang: curLang },
        });

        const getCellTrigger = () => cell.querySelector('[data-testid="userActions"], [data-testid="caret"]')
            || Array.from(cell.querySelectorAll('button[data-slot="xds-menu-trigger"], button')).find((b) => !b.classList.contains('xqb-btn') && hasSvgIconRef(b, XWEB_MORE_ICON_SELECTOR, '#icon-more-dots-hor'))
            || null;

        const btn = buildQuickActionButton(
            'block',
            (e, b) => {
                executeQuickAction({
                    user: extractUserCellInfo(cell),
                    actionKind: 'block',
                    triggerBtn: getCellTrigger(),
                    actionBtnEl: b,
                    cardNode: cell,
                    forceBypassGuard: e.shiftKey,
                });
            },
            (e, b) => {
                executeQuickAction({
                    user: extractUserCellInfo(cell),
                    actionKind: 'mute',
                    triggerBtn: getCellTrigger(),
                    actionBtnEl: b,
                    cardNode: cell,
                    forceBypassGuard: e.shiftKey,
                });
            }
        );
        btn.title = `${t('tipProfileBtn', { h: user.handle })}${config.rightClickMute ? t('tipRightMuteInline') : ''}`;
        btn.setAttribute('aria-label', t('lblBlockUser', { h: user.handle }));
        wrap.appendChild(btn);

        if (!cell.dataset.xqbHoverBound) {
            cell.dataset.xqbHoverBound = '1';
            cell.addEventListener('pointerenter', () => { lastHoveredUserCell = cell; }, { passive: true });
        }

        try {
            if (beforeSlot && beforeSlot.parentElement === row) row.insertBefore(wrap, beforeSlot);
            else row.appendChild(wrap);
        } catch (_) {}
    }

    function findAllHoverCards(scope = document) {
        const cards = new Set();
        if (scope.matches?.('[data-testid="HoverCard"]')) cards.add(scope);
        scope.querySelectorAll?.('[data-testid="HoverCard"]').forEach((c) => cards.add(c));
        // New xweb Base UI hover card shell
        safeQueryAll(scope, '[data-base-ui-portal] [role="presentation"] [data-base-ui-focusable]').forEach((shell) => {
            if (safeQuery(shell, 'a:has(> .x-avatar)') && shell.querySelector('a[href$="/following"]')) {
                cards.add(shell);
            }
        });
        return Array.from(cards);
    }

    function decorateHoverCard(card) {
        if (!card || !card.isConnected) return;
        const existing = card.querySelector('.xqb-slot-hovercard');
        if (!config.enabled || !config.mountHoverCards) {
            if (existing) existing.remove();
            return;
        }

        const user = extractHoverCardInfo(card);
        if (!user || isSelfUser(user.handle, user.userId) || isWhitelisted(user.handle)) {
            if (existing) existing.remove();
            return;
        }
        if (
            card.querySelector('button[data-testid$="-unblock"]')
            || Array.from(card.querySelectorAll('button[data-slot="xds-button"]')).some((b) => !b.classList.contains('xqb-btn') && PROFILE_BLOCKED_BTN_RE.test((b.textContent || '').trim()))
        ) {
            if (existing) existing.remove();
            return;
        }
        const curLang = resolveUiLocale();
        if (existing) {
            if (existing.dataset.xqbIcon === config.iconStyle && existing.dataset.xqbLang === curLang) return;
            existing.remove();
        }

        const followBtn = findFollowButtonInContainer(card);
        if (!followBtn) return;

        const { row, beforeSlot } = findFlexRowHostForButton(followBtn, card);
        if (!row) return;

        const wrap = el('div', {
            className: 'xqb-slot xqb-slot-hovercard',
            dataset: { xqbInjected: '1', xqbIcon: config.iconStyle, xqbLang: curLang },
        });
        const btn = buildQuickActionButton(
            'block',
            (e, b) => {
                executeQuickAction({
                    user: extractHoverCardInfo(card),
                    actionKind: 'block',
                    triggerBtn: null,
                    actionBtnEl: b,
                    cardNode: card,
                    forceBypassGuard: e.shiftKey,
                });
            },
            (e, b) => {
                executeQuickAction({
                    user: extractHoverCardInfo(card),
                    actionKind: 'mute',
                    triggerBtn: null,
                    actionBtnEl: b,
                    cardNode: card,
                    forceBypassGuard: e.shiftKey,
                });
            }
        );
        btn.title = `${t('tipProfileBtn', { h: user.handle })}${config.rightClickMute ? t('tipRightMuteInline') : ''}`;
        btn.setAttribute('aria-label', t('lblBlockUser', { h: user.handle }));
        wrap.appendChild(btn);

        try {
            if (beforeSlot && beforeSlot.parentElement === row) row.insertBefore(wrap, beforeSlot);
            else row.appendChild(wrap);
        } catch (_) {}
    }

    function syncRootClasses() {
        const root = document.documentElement;
        if (!root) return;
        root.classList.toggle('xqb-enabled', Boolean(config.enabled));
        root.classList.toggle('xqb-vis-hover', config.buttonVisibility === 'hover');
        root.classList.toggle('xqb-tint-rose', config.iconTint === 'rose');
        root.classList.toggle('xqb-hide-dock', !config.showFloatingDock);
    }

    function removeAllInjectedButtons() {
        document.querySelectorAll('.xqb-slot[data-xqb-injected="1"]').forEach((n) => n.remove());
    }

    function runFullDomScan() {
        if (!domBooted) return;
        detectSiteStack();
        detectTheme();
        detectSelfIdentity();
        syncRootClasses();

        if (!config.enabled) {
            removeAllInjectedButtons();
            return;
        }

        if (config.mountTweets) findAllTweetArticles(document).forEach(decorateTweetArticle);
        else document.querySelectorAll('.xqb-slot-tweet').forEach((n) => n.remove());

        if (config.mountProfile) decorateProfileHeader();
        else document.querySelectorAll('.xqb-slot-profile').forEach((n) => n.remove());

        if (config.mountUserCells) findAllUserCells(document).forEach(decorateUserCell);
        else document.querySelectorAll('.xqb-slot-usercell').forEach((n) => n.remove());

        if (config.mountHoverCards) findAllHoverCards(document).forEach(decorateHoverCard);
        else document.querySelectorAll('.xqb-slot-hovercard').forEach((n) => n.remove());
    }

    const pendingNodes = new Set();
    let scanTimer = null;
    let needFullScan = false;

    function scheduleScan(full = false) {
        if (full) needFullScan = true;
        if (scanTimer) return;
        scanTimer = setTimeout(() => {
            scanTimer = null;
            if (needFullScan || pendingNodes.size > 40) {
                needFullScan = false;
                pendingNodes.clear();
                runFullDomScan();
                return;
            }
            if (!config.enabled) {
                pendingNodes.clear();
                return;
            }
            detectSiteStack();
            detectSelfIdentity();
            for (const node of pendingNodes) {
                if (!node || !node.isConnected) continue;
                if (config.mountTweets) {
                    const parentArt = node.closest?.('article');
                    if (parentArt) {
                        const outer = parentArt.parentElement?.closest('article') || parentArt;
                        decorateTweetArticle(outer);
                    }
                    findAllTweetArticles(node).forEach(decorateTweetArticle);
                }
                if (config.mountUserCells) {
                    findAllUserCells(node).forEach(decorateUserCell);
                }
                if (config.mountHoverCards) {
                    findAllHoverCards(node).forEach(decorateHoverCard);
                }
                if (config.mountProfile && (
                    node.matches?.('[data-testid="userActions"], [class*="--profile-avatar-size:"]') ||
                    node.querySelector?.('[data-testid="userActions"], [class*="--profile-avatar-size:"]')
                )) {
                    decorateProfileHeader();
                }
            }
            pendingNodes.clear();
        }, 70);
    }

    function startDomObserver() {
        const observer = new MutationObserver((mutations) => {
            if (!config.enabled) return;
            let touched = false;
            for (const m of mutations) {
                if (m.type === 'attributes' && (m.target === document.body || m.target === document.documentElement)) {
                    detectTheme();
                    continue;
                }
                if (m.addedNodes.length === 0) continue;
                for (const n of m.addedNodes) {
                    if (n.nodeType !== 1) continue;
                    const id = n.id || '';
                    if (id === 'xqb-root' || id === 'xqb-toast-host' || id === 'xqb-guard-overlay') continue;
                    if (n.classList?.contains('xqb-slot') || n.closest?.('#xqb-root, #xqb-toast-host')) continue;
                    pendingNodes.add(n);
                    touched = true;
                }
            }
            if (touched) scheduleScan(false);
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['style', 'class'],
        });
    }

    /* =========================================================================
     * 9. Hover-Pause Glassmorphism Toast & Following Protection Modal
     * ========================================================================= */

    function showToast(text, opts = {}) {
        if (!document.body) return null;
        if (!toastHost || !document.contains(toastHost)) {
            toastHost = el('div', { id: 'xqb-toast-host' });
            document.body.appendChild(toastHost);
        }
        if (activeToastCtrl) activeToastCtrl.destroyImmediate();

        const { tone = 'normal', duration = 2600, onUndo = null, actionLabel = '', actionHref = '' } = opts;
        const bar = el('div', { className: `xqb-toast xqb-tone-${tone}` });
        const dot = el('span', { className: 'xqb-toast-dot' });
        const msg = el('span', { className: 'xqb-toast-msg', textContent: text });
        bar.appendChild(dot);
        bar.appendChild(msg);

        if (typeof onUndo === 'function') {
            const undoBtn = el('button', {
                type: 'button',
                className: 'xqb-toast-undo',
                title: t('undoTip'),
                onClick: (e) => {
                    stopAllEvent(e);
                    onUndo();
                },
            }, [svgIcon('rotateCcw', 13, 2.2), ` ${t('undo')}`]);
            bar.appendChild(undoBtn);
        } else if (actionLabel && actionHref) {
            const linkBtn = el('a', {
                className: 'xqb-toast-undo',
                href: actionHref,
                target: '_blank',
                rel: 'noopener noreferrer',
                style: { textDecoration: 'none' },
            }, [actionLabel, ' ', svgIcon('externalLink', 12, 2.2)]);
            bar.appendChild(linkBtn);
        }

        const prog = el('div', { className: 'xqb-toast-prog', style: { animationDuration: `${duration}ms` } });
        bar.appendChild(prog);

        toastHost.appendChild(bar);
        requestAnimationFrame(() => bar.classList.add('show'));

        let closed = false;
        let remaining = duration;
        let startedAt = Date.now();
        let timer = null;

        const close = () => {
            if (closed) return;
            closed = true;
            clearTimeout(timer);
            bar.classList.remove('show');
            setTimeout(() => { if (bar.parentElement === toastHost) bar.remove(); }, 180);
            if (activeToastCtrl === ctrl) activeToastCtrl = null;
        };

        const destroyImmediate = () => {
            if (closed) return;
            closed = true;
            clearTimeout(timer);
            if (bar.parentElement === toastHost) bar.remove();
            if (activeToastCtrl === ctrl) activeToastCtrl = null;
        };

        const arm = (ms) => {
            clearTimeout(timer);
            startedAt = Date.now();
            timer = setTimeout(close, Math.max(120, ms));
        };

        bar.addEventListener('mouseenter', () => {
            if (closed) return;
            clearTimeout(timer);
            remaining = Math.max(250, remaining - (Date.now() - startedAt));
            bar.classList.add('is-paused');
        });
        bar.addEventListener('mouseleave', () => {
            if (closed) return;
            bar.classList.remove('is-paused');
            arm(remaining);
        });
        arm(duration);

        const ctrl = {
            setText(nextText, nextTone) {
                if (closed) return;
                msg.textContent = nextText;
                if (nextTone) {
                    bar.classList.remove('xqb-tone-normal', 'xqb-tone-success', 'xqb-tone-warn', 'xqb-tone-error');
                    bar.classList.add(`xqb-tone-${nextTone}`);
                }
            },
            close,
            destroyImmediate,
        };
        activeToastCtrl = ctrl;
        return ctrl;
    }

    function showFollowingGuardConfirm(user, actionKind) {
        return new Promise((resolve) => {
            if (activeConfirmOverlay) activeConfirmOverlay.remove();

            const verb = actionKind === 'mute' ? t('verbMute') : t('verbBlock');
            const verbCap = actionKind === 'mute' ? t('verbMuteCap') : t('verbBlockCap');
            const closeWith = (val) => {
                document.removeEventListener('keydown', onKey, true);
                if (overlay.parentElement) overlay.remove();
                if (activeConfirmOverlay === overlay) activeConfirmOverlay = null;
                resolve(val);
            };
            const onKey = (e) => {
                if (e.key === 'Escape') { stopAllEvent(e); closeWith(false); }
                else if (e.key === 'Enter') { stopAllEvent(e); closeWith(true); }
            };

            const overlay = el('div', {
                id: 'xqb-guard-overlay',
                onClick: (e) => { if (e.target === overlay) closeWith(false); },
            }, [
                el('div', { className: 'xqb-guard-card', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('guardTitle') }, [
                    el('div', { className: 'xqb-guard-head' }, [
                        el('span', { className: 'xqb-guard-icon' }, [svgIcon('shield', 20, 2)]),
                        el('div', { className: 'xqb-guard-title-wrap' }, [
                            el('div', { className: 'xqb-guard-title', textContent: t('guardTitle') }),
                            el('div', { className: 'xqb-guard-sub', textContent: t('guardSub', { name: user.name, h: user.handle }) }),
                        ]),
                    ]),
                    el('div', {
                        className: 'xqb-guard-desc',
                        textContent: t('guardDesc', { verb, h: user.handle }),
                    }),
                    el('div', { className: 'xqb-guard-actions' }, [
                        el('button', {
                            type: 'button',
                            className: 'xqb-gbtn xqb-gbtn-ghost',
                            textContent: t('guardWhitelist'),
                            onClick: () => {
                                addWhitelistHandle(user.handle);
                                closeWith(false);
                            },
                        }),
                        el('button', {
                            type: 'button',
                            className: 'xqb-gbtn xqb-gbtn-cancel',
                            textContent: t('guardCancel'),
                            onClick: () => closeWith(false),
                        }),
                        el('button', {
                            type: 'button',
                            className: 'xqb-gbtn xqb-gbtn-danger',
                            textContent: t('guardConfirm', { verb: verbCap }),
                            onClick: () => closeWith(true),
                        }),
                    ]),
                ]),
            ]);

            activeConfirmOverlay = overlay;
            document.body.appendChild(overlay);
            document.addEventListener('keydown', onKey, true);
        });
    }

    /* =========================================================================
     * 10. Power-User Keyboard Shortcuts (Shift+B / Alt+Z / Alt+X)
     * ========================================================================= */

    function isTypingTarget(target) {
        if (!target || !(target instanceof Element)) return false;
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
        if (target.isContentEditable) return true;
        if (target.closest('[contenteditable="true"], [role="textbox"]')) return true;
        return false;
    }

    function installKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            if (!config.enableHotkeys) return;
            if (isTypingTarget(e.target)) return;

            const key = (e.key || '').toLowerCase();

            // Alt + X: Toggle control panel
            if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && key === 'x') {
                stopAllEvent(e);
                togglePanel();
                return;
            }

            // Alt + Z: Multi-step native undo
            if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && key === 'z') {
                stopAllEvent(e);
                undoLatestAction();
                return;
            }

            // Shift + B: Hover-block post or user cell author (Dual-Stack rweb + xweb)
            if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && key === 'b') {
                if (!config.enabled) return;
                const hoveredRaw = document.querySelector('article:hover')
                    || (lastHoveredTweet && lastHoveredTweet.isConnected && lastHoveredTweet.matches(':hover') ? lastHoveredTweet : null)
                    || document.activeElement?.closest?.('article');

                const hoveredTweet = hoveredRaw
                    ? (hoveredRaw.closest(XWEB_QUOTE_FRAME_SELECTOR)?.closest('article') || hoveredRaw.parentElement?.closest('article') || hoveredRaw)
                    : null;

                if (hoveredTweet && findOuterCaret(hoveredTweet)) {
                    stopAllEvent(e);
                    executeQuickAction({
                        user: extractTweetAuthorInfo(hoveredTweet),
                        actionKind: 'block',
                        triggerBtn: findOuterCaret(hoveredTweet),
                        actionBtnEl: hoveredTweet.querySelector('.xqb-btn-block'),
                        cardNode: hoveredTweet,
                    });
                    return;
                }

                const hoveredCell = document.querySelector('[data-testid="UserCell"]:hover')
                    || (lastHoveredUserCell && lastHoveredUserCell.isConnected && lastHoveredUserCell.matches(':hover') ? lastHoveredUserCell : null);
                if (hoveredCell) {
                    stopAllEvent(e);
                    const trigger = hoveredCell.querySelector('[data-testid="userActions"], [data-testid="caret"]')
                        || Array.from(hoveredCell.querySelectorAll('button[data-slot="xds-menu-trigger"], button')).find((b) => !b.classList.contains('xqb-btn') && hasSvgIconRef(b, XWEB_MORE_ICON_SELECTOR, '#icon-more-dots-hor'))
                        || null;
                    executeQuickAction({
                        user: extractUserCellInfo(hoveredCell),
                        actionKind: 'block',
                        triggerBtn: trigger,
                        actionBtnEl: hoveredCell.querySelector('.xqb-btn-block'),
                        cardNode: hoveredCell,
                    });
                }
            }
        }, true);
    }

    /* =========================================================================
     * 11. Adaptive Three-Theme Stylesheet (Dual-Stack Stealth & XDS Alignment)
     * ========================================================================= */

    function injectStyles() {
        if (stylesInjected) return;
        stylesInjected = true;

        const css = `
            /* === Adaptive X Theme Tokens (Lights Out / Dim / Light) === */
            :root,
            html[data-xqb-theme="dark"] {
                --xqb-icon-muted: rgb(113, 118, 123);
                --xqb-icon-rose: rgba(244, 33, 46, 0.68);
                --xqb-danger: rgb(244, 33, 46);
                --xqb-danger-soft: rgba(244, 33, 46, 0.12);
                --xqb-danger-ring: rgba(244, 33, 46, 0.32);
                --xqb-warn: rgb(255, 173, 31);
                --xqb-warn-soft: rgba(255, 173, 31, 0.14);
                --xqb-accent: rgb(29, 155, 240);
                --xqb-accent-soft: rgba(29, 155, 240, 0.14);
                --xqb-success: rgb(0, 186, 124);
                --xqb-surface: rgba(15, 18, 22, 0.92);
                --xqb-surface-solid: #101318;
                --xqb-surface-2: rgba(255, 255, 255, 0.05);
                --xqb-surface-hover: rgba(255, 255, 255, 0.09);
                --xqb-border: rgba(255, 255, 255, 0.12);
                --xqb-border-strong: rgba(255, 255, 255, 0.18);
                --xqb-text: #e7e9ea;
                --xqb-text-sub: #71767b;
                --xqb-shadow: 0 18px 46px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.06);
                --xqb-pill-border: rgb(83, 100, 113);
            }

            html[data-xqb-theme="dim"] {
                --xqb-icon-muted: rgb(139, 152, 165);
                --xqb-surface: rgba(21, 32, 43, 0.94);
                --xqb-surface-solid: #15202b;
                --xqb-surface-2: rgba(255, 255, 255, 0.06);
                --xqb-surface-hover: rgba(255, 255, 255, 0.11);
                --xqb-border: rgba(139, 152, 165, 0.24);
                --xqb-border-strong: rgba(139, 152, 165, 0.34);
                --xqb-text: #f7f9f9;
                --xqb-text-sub: #8b98a5;
                --xqb-shadow: 0 18px 46px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(139, 152, 165, 0.18);
                --xqb-pill-border: rgb(83, 100, 113);
            }

            html[data-xqb-theme="light"] {
                --xqb-icon-muted: rgb(83, 100, 113);
                --xqb-icon-rose: rgba(220, 38, 38, 0.66);
                --xqb-surface: rgba(255, 255, 255, 0.94);
                --xqb-surface-solid: #ffffff;
                --xqb-surface-2: rgba(15, 20, 25, 0.045);
                --xqb-surface-hover: rgba(15, 20, 25, 0.085);
                --xqb-border: rgba(15, 20, 25, 0.11);
                --xqb-border-strong: rgba(15, 20, 25, 0.18);
                --xqb-text: #0f1419;
                --xqb-text-sub: #536471;
                --xqb-shadow: 0 14px 38px rgba(15, 20, 25, 0.16), 0 0 0 1px rgba(15, 20, 25, 0.06);
                --xqb-pill-border: rgb(207, 217, 222);
            }

            /* === Dual-Stack Zero-Flicker Stealth Layer (rweb #layers + xweb Base UI portals) === */
            html.xqb-stealth-active #layers > div:has([data-testid="Dropdown"]),
            html.xqb-stealth-active #layers > div:has([role="menu"]),
            html.xqb-stealth-active #layers > div:has([data-testid="confirmationSheetDialog"]),
            html.xqb-stealth-active #layers > div:has([data-testid="mask"]),
            html.xqb-stealth-active #layers [data-testid="Dropdown"],
            html.xqb-stealth-active #layers [role="menu"],
            html.xqb-stealth-active #layers [data-testid="confirmationSheetDialog"],
            html.xqb-stealth-active #layers [data-testid="mask"],
            html.xqb-stealth-active [data-base-ui-portal]:has([data-slot="xds-menu-content"]),
            html.xqb-stealth-active [data-base-ui-portal]:has([role="menu"]),
            html.xqb-stealth-active [data-base-ui-portal]:has([data-slot="xds-modal-surface"]),
            html.xqb-stealth-active [data-base-ui-portal]:has([role="dialog"]),
            html.xqb-stealth-active [data-base-ui-portal]:has([data-slot="xds-modal-backdrop"]),
            html.xqb-stealth-active [data-slot="xds-menu-content"],
            html.xqb-stealth-active [data-slot="xds-modal-surface"],
            html.xqb-stealth-active [data-slot="xds-modal-backdrop"] {
                opacity: 0 !important;
                pointer-events: none !important;
                transition: none !important;
                animation: none !important;
            }

            /* Suppress duplicate native toast on both rweb and xweb (Sonner), keeping DOM alive for Undo */
            html.xqb-mute-native-toast #layers [data-testid="toast"],
            html.xqb-mute-native-toast [data-sonner-toast] {
                opacity: 0 !important;
                pointer-events: none !important;
                transition: none !important;
            }

            /* === Pixel-Matched Native Shortcut Buttons === */
            .xqb-slot {
                display: inline-flex !important;
                flex-direction: row !important;
                align-items: center !important;
                justify-content: center !important;
                gap: 2px;
                flex-shrink: 0;
                vertical-align: middle;
            }
            .xqb-slot-tweet { margin-right: 2px; }
            html[data-xqb-stack="xweb"] .xqb-slot-tweet .xqb-btn { margin: 0; }
            .xqb-slot-usercell, .xqb-slot-hovercard { margin-right: 6px; }
            .xqb-slot-profile { margin-right: 8px; margin-bottom: 12px; }
            .xqb-slot-profile-xweb { margin-bottom: 0 !important; }

            .xqb-btn {
                position: relative;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 32px;
                height: 32px;
                padding: 0;
                margin: -6px 0;
                border: none;
                border-radius: 9999px;
                background: transparent;
                color: var(--xqb-icon-muted);
                cursor: pointer;
                outline: none;
                transition: background-color 0.16s ease, color 0.16s ease, transform 0.12s ease, opacity 0.16s ease;
                -webkit-tap-highlight-color: transparent;
            }

            html.xqb-tint-rose .xqb-btn-block:not(.xqb-btn-profile-pill) {
                color: var(--xqb-icon-rose);
            }

            .xqb-slot-usercell .xqb-btn,
            .xqb-slot-hovercard .xqb-btn {
                width: 30px;
                height: 30px;
                margin: 0;
            }

            .xqb-btn-profile-pill {
                width: 34px !important;
                height: 34px !important;
                margin: 0 !important;
                border: 1px solid var(--xqb-pill-border) !important;
                color: var(--xqb-text) !important;
            }
            .xqb-btn-profile-pill:hover {
                border-color: var(--xqb-danger) !important;
                color: var(--xqb-danger) !important;
                background-color: var(--xqb-danger-soft) !important;
            }

            .xqb-btn-block:hover {
                color: var(--xqb-danger) !important;
                background-color: var(--xqb-danger-soft) !important;
            }
            .xqb-btn-mute:hover {
                color: var(--xqb-warn) !important;
                background-color: var(--xqb-warn-soft) !important;
            }
            .xqb-btn-not_interested:hover {
                color: var(--xqb-accent) !important;
                background-color: var(--xqb-accent-soft) !important;
            }
            .xqb-btn:active { transform: scale(0.88); }
            .xqb-btn:focus-visible { box-shadow: 0 0 0 2px var(--xqb-danger-ring); }

            .xqb-btn-icon, .xqb-btn-spin {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                line-height: 1;
                pointer-events: none;
            }
            .xqb-btn-spin { display: none; }
            .xqb-btn.is-busy {
                pointer-events: none;
                color: var(--xqb-danger) !important;
                background-color: var(--xqb-danger-soft) !important;
            }
            .xqb-btn.is-busy .xqb-btn-icon { display: none; }
            .xqb-btn.is-busy .xqb-btn-spin {
                display: inline-flex;
                animation: xqb-spin 0.72s linear infinite;
            }

            html.xqb-vis-hover article .xqb-slot-tweet {
                opacity: 0;
                transition: opacity 0.16s ease;
            }
            html.xqb-vis-hover article:hover .xqb-slot-tweet,
            html.xqb-vis-hover article:focus-within .xqb-slot-tweet,
            html.xqb-vis-hover article .xqb-slot-tweet:has(.is-busy) {
                opacity: 1;
            }

            /* === Card Exit & Restore Transitions === */
            .xqb-card-pending {
                opacity: 0.42 !important;
                pointer-events: none !important;
                transition: opacity 0.12s ease !important;
            }
            .xqb-card-exiting {
                opacity: 0 !important;
                transform: scale(0.985) !important;
                transition: opacity 0.16s ease, transform 0.16s ease !important;
                pointer-events: none !important;
            }
            .xqb-card-dismissed { display: none !important; }
            .xqb-card-restored { animation: xqb-restore-in 0.26s ease both; }

            @keyframes xqb-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            @keyframes xqb-restore-in { from { opacity: 0.15; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
            @keyframes xqb-toast-prog { from { transform: scaleX(1); } to { transform: scaleX(0); } }

            /* === Hover-Pause Glassmorphism Toast === */
            #xqb-toast-host {
                position: fixed;
                left: 50%;
                bottom: 26px;
                transform: translateX(-50%);
                z-index: 2147483645;
                pointer-events: none;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            }
            .xqb-toast {
                position: relative;
                display: inline-flex;
                align-items: center;
                gap: 10px;
                max-width: min(92vw, 540px);
                padding: 11px 16px;
                border-radius: 14px;
                background: var(--xqb-surface);
                backdrop-filter: blur(18px) saturate(160%);
                -webkit-backdrop-filter: blur(18px) saturate(160%);
                border: 1px solid var(--xqb-border-strong);
                box-shadow: var(--xqb-shadow);
                color: var(--xqb-text);
                font-size: 13.5px;
                font-weight: 500;
                line-height: 1.35;
                overflow: hidden;
                pointer-events: auto;
                opacity: 0;
                transform: translateY(10px) scale(0.97);
                transition: opacity 0.18s ease, transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
            }
            .xqb-toast.show { opacity: 1; transform: translateY(0) scale(1); }
            .xqb-toast-dot { width: 8px; height: 8px; border-radius: 999px; background: var(--xqb-accent); flex-shrink: 0; }
            .xqb-tone-success .xqb-toast-dot { background: var(--xqb-success); box-shadow: 0 0 8px rgba(0, 186, 124, 0.55); }
            .xqb-tone-warn .xqb-toast-dot { background: var(--xqb-warn); }
            .xqb-tone-error .xqb-toast-dot { background: var(--xqb-danger); box-shadow: 0 0 8px rgba(244, 33, 46, 0.55); }
            .xqb-toast-msg { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .xqb-toast-undo {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                padding: 4px 10px;
                border: 1px solid var(--xqb-border-strong);
                border-radius: 999px;
                background: var(--xqb-surface-2);
                color: var(--xqb-accent);
                font-size: 12.5px;
                font-weight: 700;
                cursor: pointer;
                flex-shrink: 0;
                transition: background-color 0.14s ease, border-color 0.14s ease;
            }
            .xqb-toast-undo:hover { background: var(--xqb-accent-soft); border-color: var(--xqb-accent); }
            .xqb-toast-prog {
                position: absolute;
                left: 0;
                right: 0;
                bottom: 0;
                height: 2.5px;
                background: linear-gradient(90deg, var(--xqb-danger), var(--xqb-accent));
                transform-origin: left center;
                animation-name: xqb-toast-prog;
                animation-timing-function: linear;
                animation-fill-mode: forwards;
            }
            .xqb-tone-success .xqb-toast-prog { background: var(--xqb-success); }
            .xqb-tone-warn .xqb-toast-prog { background: var(--xqb-warn); }
            .xqb-tone-error .xqb-toast-prog { background: var(--xqb-danger); }
            .xqb-toast.is-paused .xqb-toast-prog { animation-play-state: paused; }

            /* === Following Protection Modal === */
            #xqb-guard-overlay {
                position: fixed;
                inset: 0;
                z-index: 2147483646;
                display: flex;
                align-items: center;
                justify-content: center;
                background: rgba(0, 0, 0, 0.56);
                backdrop-filter: blur(6px);
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            }
            .xqb-guard-card {
                width: min(92vw, 400px);
                padding: 20px;
                border-radius: 18px;
                background: var(--xqb-surface-solid);
                border: 1px solid var(--xqb-border-strong);
                box-shadow: var(--xqb-shadow);
                color: var(--xqb-text);
            }
            .xqb-guard-head { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
            .xqb-guard-icon {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 40px;
                height: 40px;
                border-radius: 12px;
                background: var(--xqb-warn-soft);
                color: var(--xqb-warn);
                flex-shrink: 0;
            }
            .xqb-guard-title { font-size: 15px; font-weight: 700; }
            .xqb-guard-sub { font-size: 12.5px; color: var(--xqb-text-sub); margin-top: 2px; }
            .xqb-guard-desc { font-size: 13px; line-height: 1.55; color: var(--xqb-text-sub); margin-bottom: 18px; }
            .xqb-guard-actions { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
            .xqb-gbtn {
                padding: 8px 14px;
                border-radius: 999px;
                font-size: 13px;
                font-weight: 600;
                cursor: pointer;
                border: 1px solid transparent;
                transition: opacity 0.14s ease, background-color 0.14s ease;
            }
            .xqb-gbtn-ghost { margin-right: auto; background: transparent; color: var(--xqb-accent); padding-left: 6px; padding-right: 6px; }
            .xqb-gbtn-ghost:hover { text-decoration: underline; }
            .xqb-gbtn-cancel { background: var(--xqb-surface-2); border-color: var(--xqb-border); color: var(--xqb-text); }
            .xqb-gbtn-cancel:hover { background: var(--xqb-surface-hover); }
            .xqb-gbtn-danger { background: var(--xqb-danger); color: #ffffff; }
            .xqb-gbtn-danger:hover { opacity: 0.9; }

            /* === Draggable Floating Pill & Three-Tab Control Panel === */
            #xqb-root {
                position: fixed;
                left: 18px;
                bottom: 18px;
                z-index: 2147483640;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                color: var(--xqb-text);
                user-select: none;
            }
            html.xqb-hide-dock #xqb-dock-badge { display: none !important; }

            #xqb-dock-badge {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                height: 36px;
                padding: 0 13px 0 11px;
                border-radius: 9999px;
                background: var(--xqb-surface);
                backdrop-filter: blur(16px) saturate(150%);
                -webkit-backdrop-filter: blur(16px) saturate(150%);
                border: 1px solid var(--xqb-border-strong);
                box-shadow: var(--xqb-shadow);
                color: var(--xqb-text);
                font-size: 12.5px;
                font-weight: 600;
                cursor: grab;
                transition: border-color 0.16s ease, transform 0.16s ease, opacity 0.16s ease;
            }
            #xqb-dock-badge:active { cursor: grabbing; }
            #xqb-dock-badge:hover { border-color: var(--xqb-danger); }
            #xqb-dock-badge.is-disabled { opacity: 0.58; }
            #xqb-dock-badge.is-cooling { border-color: var(--xqb-warn); }

            .xqb-dock-icon { display: inline-flex; color: var(--xqb-danger); }
            #xqb-dock-badge.is-busy .xqb-dock-icon { animation: xqb-spin 0.8s linear infinite; }
            .xqb-dock-dot { width: 6px; height: 6px; border-radius: 999px; background: var(--xqb-success); }
            #xqb-dock-badge.is-disabled .xqb-dock-dot { background: var(--xqb-text-sub); }
            #xqb-dock-badge.is-cooling .xqb-dock-dot { background: var(--xqb-warn); }

            #xqb-panel {
                position: absolute;
                left: 0;
                bottom: 46px;
                width: 404px;
                max-width: calc(100vw - 24px);
                max-height: min(78vh, 640px);
                display: none;
                flex-direction: column;
                border-radius: 18px;
                background: var(--xqb-surface);
                backdrop-filter: blur(22px) saturate(170%);
                -webkit-backdrop-filter: blur(22px) saturate(170%);
                border: 1px solid var(--xqb-border-strong);
                box-shadow: var(--xqb-shadow);
                overflow: hidden;
            }
            #xqb-panel.open { display: flex; }
            #xqb-root.align-right #xqb-panel { left: auto; right: 0; }
            #xqb-root.open-down #xqb-panel { bottom: auto; top: 46px; }
            html.xqb-hide-dock #xqb-panel { position: fixed; right: 20px; bottom: 20px; left: auto; top: auto; }

            .xqb-p-head { display: flex; align-items: center; justify-content: space-between; padding: 14px 16px 12px; border-bottom: 1px solid var(--xqb-border); }
            .xqb-p-brand { display: flex; align-items: center; gap: 9px; }
            .xqb-p-logo {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 30px;
                height: 30px;
                border-radius: 10px;
                background: var(--xqb-danger-soft);
                color: var(--xqb-danger);
            }
            .xqb-p-title { font-size: 14px; font-weight: 700; letter-spacing: -0.01em; }
            .xqb-p-ver { font-size: 11px; color: var(--xqb-text-sub); margin-top: 1px; }
            .xqb-p-head-actions { display: flex; align-items: center; gap: 6px; }
            .xqb-icon-btn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 30px;
                height: 30px;
                border: 1px solid transparent;
                border-radius: 999px;
                background: transparent;
                color: var(--xqb-text-sub);
                cursor: pointer;
                transition: background-color 0.14s ease, color 0.14s ease;
            }
            .xqb-icon-btn:hover { background: var(--xqb-surface-hover); color: var(--xqb-text); }
            .xqb-icon-btn:disabled { opacity: 0.35; cursor: not-allowed; }

            .xqb-tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 8px 12px; border-bottom: 1px solid var(--xqb-border); }
            .xqb-tab {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 5px;
                height: 32px;
                border: none;
                border-radius: 10px;
                background: transparent;
                color: var(--xqb-text-sub);
                font-size: 12.5px;
                font-weight: 600;
                cursor: pointer;
                transition: background-color 0.14s ease, color 0.14s ease;
            }
            .xqb-tab:hover { background: var(--xqb-surface-2); color: var(--xqb-text); }
            .xqb-tab.active { background: var(--xqb-surface-hover); color: var(--xqb-text); }
            .xqb-tab-badge {
                font-size: 10.5px;
                padding: 1px 6px;
                border-radius: 999px;
                background: var(--xqb-danger-soft);
                color: var(--xqb-danger);
                font-weight: 700;
            }

            .xqb-p-body { flex: 1; overflow-y: auto; padding: 12px 14px 16px; scrollbar-width: thin; }
            .xqb-section-label {
                font-size: 11px;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.05em;
                color: var(--xqb-text-sub);
                margin: 12px 2px 7px;
            }
            .xqb-section-label:first-child { margin-top: 2px; }

            .xqb-mode-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; margin-bottom: 8px; }
            .xqb-mode-card {
                display: flex;
                flex-direction: column;
                align-items: flex-start;
                gap: 3px;
                padding: 9px 10px;
                border-radius: 12px;
                border: 1px solid var(--xqb-border);
                background: var(--xqb-surface-2);
                color: var(--xqb-text);
                cursor: pointer;
                text-align: left;
                transition: border-color 0.15s ease, background-color 0.15s ease;
            }
            .xqb-mode-card:hover { background: var(--xqb-surface-hover); }
            .xqb-mode-card.active { border-color: var(--xqb-danger); background: var(--xqb-danger-soft); }
            .xqb-mode-name { font-size: 12px; font-weight: 700; }
            .xqb-mode-sub { font-size: 10.5px; color: var(--xqb-text-sub); line-height: 1.3; }

            .xqb-switch-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 8px 10px;
                border-radius: 11px;
                cursor: pointer;
                transition: background-color 0.13s ease;
            }
            .xqb-switch-row:hover { background: var(--xqb-surface-2); }
            .xqb-switch-row.is-master { background: var(--xqb-surface-2); border: 1px solid var(--xqb-border); margin-bottom: 8px; }
            .xqb-switch-title { font-size: 13px; font-weight: 600; display: block; }
            .xqb-switch-sub { font-size: 11px; color: var(--xqb-text-sub); display: block; margin-top: 1px; }

            .xqb-switch { position: relative; width: 36px; height: 20px; flex-shrink: 0; }
            .xqb-switch input { opacity: 0; width: 0; height: 0; position: absolute; }
            .xqb-slider { position: absolute; inset: 0; border-radius: 999px; background: rgba(128, 128, 128, 0.35); transition: background-color 0.16s ease; }
            .xqb-slider::after {
                content: '';
                position: absolute;
                left: 2px;
                top: 2px;
                width: 16px;
                height: 16px;
                border-radius: 999px;
                background: #ffffff;
                box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
                transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
            }
            .xqb-switch input:checked + .xqb-slider { background: var(--xqb-danger); }
            .xqb-switch input:checked + .xqb-slider::after { transform: translateX(16px); }

            .xqb-seg {
                display: grid;
                grid-auto-flow: column;
                grid-auto-columns: 1fr;
                gap: 4px;
                padding: 3px;
                border-radius: 10px;
                background: var(--xqb-surface-2);
                border: 1px solid var(--xqb-border);
                margin-bottom: 8px;
            }
            .xqb-seg-btn {
                height: 28px;
                border: none;
                border-radius: 8px;
                background: transparent;
                color: var(--xqb-text-sub);
                font-size: 11.5px;
                font-weight: 600;
                cursor: pointer;
                padding: 0 4px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                transition: background-color 0.14s ease, color 0.14s ease;
            }
            .xqb-seg-btn.active {
                background: var(--xqb-surface-solid);
                color: var(--xqb-text);
                box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
            }

            .xqb-kbd-bar {
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
                margin-top: 10px;
                padding: 9px 10px;
                border-radius: 11px;
                background: var(--xqb-surface-2);
                border: 1px solid var(--xqb-border);
                font-size: 11.5px;
                color: var(--xqb-text-sub);
            }
            .xqb-kbd-item { display: inline-flex; align-items: center; gap: 4px; }
            .xqb-kbd {
                padding: 1px 5px;
                border-radius: 5px;
                border: 1px solid var(--xqb-border-strong);
                background: var(--xqb-surface-solid);
                color: var(--xqb-text);
                font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
                font-size: 10.5px;
                font-weight: 600;
            }

            .xqb-stat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 10px; }
            .xqb-stat-box { padding: 8px 6px; border-radius: 11px; background: var(--xqb-surface-2); border: 1px solid var(--xqb-border); text-align: center; }
            .xqb-stat-num { font-size: 15px; font-weight: 800; color: var(--xqb-text); }
            .xqb-stat-lbl { font-size: 10.5px; color: var(--xqb-text-sub); margin-top: 2px; }

            .xqb-search-row { display: flex; gap: 6px; margin-bottom: 10px; }
            .xqb-input {
                flex: 1;
                min-width: 0;
                height: 34px;
                padding: 0 11px;
                border-radius: 10px;
                border: 1px solid var(--xqb-border);
                background: var(--xqb-surface-2);
                color: var(--xqb-text);
                font-size: 12.5px;
                outline: none;
            }
            .xqb-input:focus { border-color: var(--xqb-accent); }

            .xqb-btn-sm {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 5px;
                height: 32px;
                padding: 0 11px;
                border-radius: 10px;
                border: 1px solid var(--xqb-border);
                background: var(--xqb-surface-2);
                color: var(--xqb-text);
                font-size: 12px;
                font-weight: 600;
                cursor: pointer;
                white-space: nowrap;
                transition: background-color 0.14s ease, border-color 0.14s ease;
            }
            .xqb-btn-sm:hover { background: var(--xqb-surface-hover); border-color: var(--xqb-border-strong); }
            .xqb-btn-sm.is-primary { background: var(--xqb-accent); border-color: var(--xqb-accent); color: #fff; }
            .xqb-btn-sm.is-danger { color: var(--xqb-danger); border-color: rgba(244, 33, 46, 0.35); }
            .xqb-btn-sm.is-danger:hover { background: var(--xqb-danger-soft); }

            .xqb-hist-list { display: flex; flex-direction: column; gap: 6px; }
            .xqb-hist-item { display: flex; align-items: flex-start; gap: 9px; padding: 9px 10px; border-radius: 12px; background: var(--xqb-surface-2); border: 1px solid var(--xqb-border); }
            .xqb-hist-item.is-undone { opacity: 0.55; }
            .xqb-hist-avatar {
                width: 32px;
                height: 32px;
                border-radius: 999px;
                background: var(--xqb-danger-soft);
                color: var(--xqb-danger);
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 13px;
                font-weight: 700;
                overflow: hidden;
                flex-shrink: 0;
            }
            .xqb-hist-avatar img { width: 100%; height: 100%; object-fit: cover; }
            .xqb-hist-main { flex: 1; min-width: 0; }
            .xqb-hist-top { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
            .xqb-hist-name { font-size: 12.5px; font-weight: 700; max-width: 135px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            .xqb-hist-handle { font-size: 11.5px; color: var(--xqb-text-sub); text-decoration: none; }
            .xqb-hist-handle:hover { color: var(--xqb-accent); text-decoration: underline; }
            .xqb-hist-tag { font-size: 10px; padding: 1px 5px; border-radius: 5px; background: var(--xqb-surface-hover); color: var(--xqb-text-sub); font-weight: 600; }
            .xqb-hist-tag.is-mute { color: var(--xqb-warn); background: var(--xqb-warn-soft); }
            .xqb-hist-tag.is-undone { color: var(--xqb-success); background: rgba(0, 186, 124, 0.14); }
            .xqb-hist-snippet { font-size: 11.5px; color: var(--xqb-text-sub); margin-top: 3px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            .xqb-hist-meta { font-size: 10.5px; color: var(--xqb-text-sub); margin-top: 3px; }
            .xqb-hist-ops { display: flex; flex-direction: column; gap: 4px; flex-shrink: 0; }
            .xqb-mini-btn {
                padding: 4px 8px;
                border-radius: 8px;
                border: 1px solid var(--xqb-border);
                background: var(--xqb-surface-solid);
                color: var(--xqb-text);
                font-size: 11px;
                font-weight: 600;
                cursor: pointer;
                text-decoration: none;
                text-align: center;
                transition: border-color 0.13s ease, color 0.13s ease;
            }
            .xqb-mini-btn:hover { border-color: var(--xqb-accent); color: var(--xqb-accent); }

            .xqb-chip-box {
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
                padding: 10px;
                border-radius: 12px;
                background: var(--xqb-surface-2);
                border: 1px solid var(--xqb-border);
                min-height: 46px;
                margin-bottom: 10px;
            }
            .xqb-chip {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 4px 9px;
                border-radius: 999px;
                background: var(--xqb-surface-solid);
                border: 1px solid var(--xqb-border-strong);
                color: var(--xqb-text);
                font-size: 12px;
                font-weight: 600;
                cursor: pointer;
            }
            .xqb-chip:hover { border-color: var(--xqb-danger); color: var(--xqb-danger); }

            .xqb-empty { font-size: 12px; color: var(--xqb-text-sub); text-align: center; width: 100%; padding: 10px 4px; }
            .xqb-tool-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 7px; margin-top: 8px; }
            .xqb-diag-box {
                margin-top: 10px;
                padding: 10px 12px;
                border-radius: 12px;
                background: var(--xqb-surface-2);
                border: 1px solid var(--xqb-border);
                font-size: 11.5px;
                line-height: 1.65;
                color: var(--xqb-text-sub);
            }
            .xqb-diag-row { display: flex; justify-content: space-between; gap: 8px; }
            .xqb-diag-val { color: var(--xqb-text); font-weight: 600; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
        `;

        if (typeof GM_addStyle === 'function') {
            GM_addStyle(css);
        } else {
            const style = document.createElement('style');
            style.textContent = css;
            (document.head || document.documentElement).appendChild(style);
        }
    }

    /* =========================================================================
     * 12. Draggable Floating Pill & Three-Tab Control Panel
     * ========================================================================= */

    function addWhitelistHandle(raw) {
        const parts = String(raw || '').split(/[\s,，;；]+/).filter(Boolean);
        let added = 0;
        for (const p of parts) {
            const h = normalizeHandle(p);
            if (!h || whitelistSet.has(h.toLowerCase())) continue;
            whitelist.unshift(h);
            whitelistSet.add(h.toLowerCase());
            added++;
        }
        if (whitelist.length > MAX_WHITELIST) whitelist.length = MAX_WHITELIST;
        if (added > 0) {
            persistWhitelist();
            renderWhitelistUI();
            runFullDomScan();
            showToast(t('toastWlAdded', { n: added }), { tone: 'success', duration: 2000 });
        } else {
            showToast(t('toastWlInvalid'), { tone: 'warn', duration: 1800 });
        }
    }

    function removeWhitelistHandle(h) {
        const k = handleKey(h);
        whitelist = whitelist.filter((item) => item.toLowerCase() !== k);
        persistWhitelist();
        renderWhitelistUI();
        runFullDomScan();
    }

    function exportBackupJson() {
        const payload = {
            app: 'x-ultimate-quick-block',
            version: VERSION,
            exportedAt: new Date().toISOString(),
            config,
            whitelist,
            history: historyList,
            stats,
        };
        downloadTextFile(
            JSON.stringify(payload, null, 2),
            `x-quickblock-backup-${getTodayKey()}.json`,
            'application/json;charset=utf-8'
        );
        showToast(t('toastJsonExported'), { tone: 'success', duration: 2200 });
    }

    function exportHistoryCsv() {
        if (historyList.length === 0) {
            showToast(t('toastCsvEmpty'), { tone: 'warn', duration: 1800 });
            return;
        }
        const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const lines = ['handle,user_id,name,action,status,channel,time,snippet'];
        for (const h of historyList) {
            lines.push([
                esc(h.handle),
                esc(h.userId),
                esc(h.name),
                esc(h.action),
                esc(h.status),
                esc(h.channel),
                esc(new Date(h.ts).toISOString()),
                esc(h.snippet),
            ].join(','));
        }
        downloadTextFile(
            '\uFEFF' + lines.join('\n'),
            `x-blocked-users-${getTodayKey()}.csv`,
            'text/csv;charset=utf-8'
        );
        showToast(t('toastCsvExported', { n: historyList.length }), { tone: 'success', duration: 2200 });
    }

    function downloadTextFile(text, filename, mime) {
        const blob = new Blob([text], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = el('a', { href: url, download: filename });
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function importBackupJsonFile(file) {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const parsed = JSON.parse(String(reader.result || ''));
                if (!parsed || typeof parsed !== 'object') throw new Error('invalid');
                if (parsed.config) { config = sanitizeConfig(parsed.config); persistConfig(); }
                if (Array.isArray(parsed.whitelist)) { whitelist = sanitizeWhitelist(parsed.whitelist); persistWhitelist(); }
                if (Array.isArray(parsed.history)) { historyList = sanitizeHistory(parsed.history); persistHistory(); }
                if (parsed.stats) { stats = sanitizeStats(parsed.stats); persistStats(); }
                handleLocaleRefresh(true);
                showToast(t('toastImportOk', { h: historyList.length, w: whitelist.length }), { tone: 'success', duration: 2600 });
            } catch (_) {
                showToast(t('toastImportErr'), { tone: 'error', duration: 2600 });
            }
        };
        reader.readAsText(file, 'utf-8');
    }

    function makeSwitchRow(title, sub, checked, onChange, isMaster = false) {
        const input = el('input', {
            type: 'checkbox',
            checked,
            onChange: () => onChange(input.checked),
        });
        const row = el('label', { className: isMaster ? 'xqb-switch-row is-master' : 'xqb-switch-row' }, [
            el('span', {}, [
                el('span', { className: 'xqb-switch-title', textContent: title }),
                sub ? el('span', { className: 'xqb-switch-sub', textContent: sub }) : null,
            ]),
            el('span', { className: 'xqb-switch' }, [input, el('span', { className: 'xqb-slider' })]),
        ]);
        return { row, input };
    }

    function updateDockStatus() {
        if (!uiRefs) return;
        const { badge, badgeText, undoBtn, histCountBadge } = uiRefs;
        const coolingMs = Math.max(0, rateLimitUntil - Date.now());
        const busy = isQueueRunning || actionQueue.length > 0;

        badge.classList.toggle('is-disabled', !config.enabled);
        badge.classList.toggle('is-busy', busy);
        badge.classList.toggle('is-cooling', coolingMs > 0);

        if (!config.enabled) {
            badgeText.textContent = t('dockPaused');
        } else if (coolingMs > 0) {
            badgeText.textContent = t('dockCooling', { s: Math.ceil(coolingMs / 1000) });
        } else if (busy) {
            badgeText.textContent = t('dockBusy', { n: actionQueue.length + 1 });
        } else {
            const today = getTodayKey();
            const count = stats.day === today ? stats.todayBlocks : 0;
            badgeText.textContent = count > 0 ? t('dockToday', { n: count }) : t('dockIdle');
        }

        if (undoBtn) {
            const avail = undoStack.filter((r) => !r.undone && r.entry?.status !== 'undone').length;
            undoBtn.disabled = avail === 0 && !historyList.some((h) => h.status === 'active');
            const tip = avail > 0 ? t('undoCountTip', { n: avail }) : t('undoTip');
            undoBtn.title = tip;
            undoBtn.setAttribute('aria-label', tip);
        }
        if (histCountBadge) {
            histCountBadge.textContent = String(historyList.filter((h) => h.status === 'active').length);
        }
    }

    function renderHistoryUI() {
        if (!uiRefs || !uiRefs.histList) return;
        const { histList, statToday, statTotal, statNative, statUndos } = uiRefs;

        const today = getTodayKey();
        if (statToday) statToday.textContent = String(stats.day === today ? stats.todayBlocks : 0);
        if (statTotal) statTotal.textContent = String(stats.totalBlocks);
        if (statNative) statNative.textContent = String(stats.stealthOk + stats.confirmOk);
        if (statUndos) statUndos.textContent = String(stats.totalUndos);

        clearNode(histList);
        const q = historySearchQuery.trim().toLowerCase();
        const filtered = q
            ? historyList.filter((h) =>
                (h.handle && h.handle.toLowerCase().includes(q)) ||
                (h.name && h.name.toLowerCase().includes(q)) ||
                (h.snippet && h.snippet.toLowerCase().includes(q))
            )
            : historyList;

        if (filtered.length === 0) {
            histList.appendChild(el('div', {
                className: 'xqb-empty',
                textContent: historyList.length === 0 ? t('emptyHistNone') : t('emptyHistSearch'),
            }));
            return;
        }

        const limit = Math.min(filtered.length, 80);
        for (let i = 0; i < limit; i++) {
            const item = filtered[i];
            const isUndone = item.status === 'undone';
            const isMute = item.action === 'mute';

            const avatarNode = el('div', { className: 'xqb-hist-avatar' });
            if (item.avatar) {
                avatarNode.appendChild(el('img', { src: item.avatar, alt: item.handle || t('avatarAlt'), loading: 'lazy' }));
            } else {
                avatarNode.textContent = (item.handle || item.name || '?').slice(0, 1).toUpperCase();
            }

            const ops = el('div', { className: 'xqb-hist-ops' });
            if (!isUndone) {
                ops.appendChild(el('button', {
                    type: 'button',
                    className: 'xqb-mini-btn',
                    textContent: isMute ? t('btnUnmute') : t('btnUnblock'),
                    onClick: () => undoHistoryEntry(item, []),
                }));
            }
            if (item.handle) {
                ops.appendChild(el('a', {
                    className: 'xqb-mini-btn',
                    href: `https://x.com/${encodeURIComponent(item.handle)}`,
                    target: '_blank',
                    rel: 'noopener noreferrer',
                    textContent: t('btnOpenProfile'),
                }));
            }

            const channelLabel = item.channel === 'api' ? t('tagApi') : (item.channel === 'confirm' ? t('tagConfirm') : t('tagStealth'));

            histList.appendChild(el('div', { className: isUndone ? 'xqb-hist-item is-undone' : 'xqb-hist-item' }, [
                avatarNode,
                el('div', { className: 'xqb-hist-main' }, [
                    el('div', { className: 'xqb-hist-top' }, [
                        el('span', { className: 'xqb-hist-name', textContent: item.name || item.handle || item.userId || t('unknownUser') }),
                        item.handle ? el('a', {
                            className: 'xqb-hist-handle',
                            href: `https://x.com/${encodeURIComponent(item.handle)}`,
                            target: '_blank',
                            rel: 'noopener noreferrer',
                            textContent: `@${item.handle}`,
                        }) : null,
                        el('span', {
                            className: isUndone ? 'xqb-hist-tag is-undone' : (isMute ? 'xqb-hist-tag is-mute' : 'xqb-hist-tag'),
                            textContent: isUndone ? t('tagUndone') : (isMute ? t('tagMuted') : t('tagBlocked')),
                        }),
                    ]),
                    item.snippet ? el('div', { className: 'xqb-hist-snippet', textContent: item.snippet }) : null,
                    el('div', {
                        className: 'xqb-hist-meta',
                        textContent: `${formatRelativeTime(item.ts)} · ${channelLabel}${item.userId ? ` · ID:${item.userId}` : ''}`,
                    }),
                ]),
                ops,
            ]));
        }

        if (filtered.length > limit) {
            histList.appendChild(el('div', {
                className: 'xqb-empty',
                textContent: t('histTruncated', { n: limit, total: filtered.length }),
            }));
        }
    }

    function renderWhitelistUI() {
        if (!uiRefs || !uiRefs.wlBox) return;
        clearNode(uiRefs.wlBox);
        if (whitelist.length === 0) {
            uiRefs.wlBox.appendChild(el('div', { className: 'xqb-empty', textContent: t('emptyWhitelist') }));
            return;
        }
        for (const h of whitelist) {
            uiRefs.wlBox.appendChild(el('span', {
                className: 'xqb-chip',
                title: t('chipRemoveTip'),
                textContent: `@${h} ×`,
                onClick: () => removeWhitelistHandle(h),
            }));
        }
    }

    function renderDiagnosticsUI() {
        if (!uiRefs || !uiRefs.diagBox) return;
        const stack = detectSiteStack();
        detectSelfIdentity();
        detectTheme();
        clearNode(uiRefs.diagBox);
        const ct0Ok = Boolean(getCookie('ct0'));
        const stackLabel = stack === 'xweb'
            ? t('diagStackXweb')
            : (stack === 'rweb' ? t('diagStackRweb') : t('diagStackAuto'));
        const themeLabel = currentTheme === 'light'
            ? t('diagThemeLight')
            : (currentTheme === 'dim' ? t('diagThemeDim') : t('diagThemeDark'));
        const rows = [
            [t('diagSiteStack'), stackLabel],
            [t('diagIdentity'), selfHandle ? `@${selfHandle}` : (selfUserId ? `UID:${selfUserId}` : t('diagDetecting'))],
            [t('diagCsrf'), ct0Ok ? t('diagCsrfOk') : t('diagCsrfMissing')],
            [t('diagCache'), t('diagCacheVal', { n: userByHandle.size })],
            [t('diagTheme'), themeLabel],
            [t('diagCooldown'), rateLimitUntil > Date.now() ? t('diagCoolingVal', { s: Math.ceil((rateLimitUntil - Date.now()) / 1000) }) : t('diagHealthy')],
        ];
        for (const [k, v] of rows) {
            uiRefs.diagBox.appendChild(el('div', { className: 'xqb-diag-row' }, [
                el('span', { textContent: k }),
                el('span', { className: 'xqb-diag-val', textContent: v }),
            ]));
        }
    }

    function syncPanelControls() {
        if (!uiRefs) return;
        uiRefs.swEnabled.checked = config.enabled;
        uiRefs.swTweets.checked = config.mountTweets;
        uiRefs.swProfile.checked = config.mountProfile;
        uiRefs.swUserCells.checked = config.mountUserCells;
        uiRefs.swHoverCards.checked = config.mountHoverCards;
        uiRefs.swProtectFollow.checked = config.protectFollowing;
        uiRefs.swRightMute.checked = config.rightClickMute;
        uiRefs.swCascade.checked = config.cascadeHideSameUser;
        uiRefs.swSuppressToast.checked = config.suppressNativeToast;
        uiRefs.swHotkeys.checked = config.enableHotkeys;
        uiRefs.swShowDock.checked = config.showFloatingDock;
        uiRefs.swSnippet.checked = config.recordSnippet;

        uiRefs.modeCards.forEach((c) => c.classList.toggle('active', c.dataset.val === config.engineMode));
        uiRefs.visBtns.forEach((b) => b.classList.toggle('active', b.dataset.val === config.buttonVisibility));
        uiRefs.iconStyleBtns.forEach((b) => b.classList.toggle('active', b.dataset.val === config.iconStyle));
        uiRefs.iconTintBtns.forEach((b) => b.classList.toggle('active', b.dataset.val === config.iconTint));
        uiRefs.secBtns.forEach((b) => b.classList.toggle('active', b.dataset.val === config.secondaryButton));
        uiRefs.paceBtns.forEach((b) => b.classList.toggle('active', b.dataset.val === config.pacing));
        uiRefs.langBtns.forEach((b) => b.classList.toggle('active', b.dataset.val === config.uiLang));
    }

    function updatePanelDirection() {
        if (!uiRefs) return;
        const { root, badge } = uiRefs;
        if (!config.showFloatingDock) {
            root.classList.remove('align-right', 'open-down');
            return;
        }
        const r = badge.getBoundingClientRect();
        root.classList.toggle('align-right', r.left + 412 > window.innerWidth && r.right >= 412);
        root.classList.toggle('open-down', r.top < 460 && (window.innerHeight - r.bottom) > r.top);
    }

    function applySavedDockPos(root) {
        const saved = parseStoredJson(KEYS.DOCK, null);
        if (saved && typeof saved.left === 'number' && typeof saved.bottom === 'number') {
            root.style.left = `${Math.max(8, Math.min(window.innerWidth - 140, saved.left))}px`;
            root.style.bottom = `${Math.max(8, Math.min(window.innerHeight - 48, saved.bottom))}px`;
        }
    }

    function resetDockPosition() {
        if (uiRefs?.root) {
            uiRefs.root.style.left = '18px';
            uiRefs.root.style.bottom = '18px';
            updatePanelDirection();
        }
        gmSet(KEYS.DOCK, JSON.stringify({ left: 18, bottom: 18 }));
        if (!config.showFloatingDock) {
            config.showFloatingDock = true;
            persistConfig();
            syncRootClasses();
            syncPanelControls();
        }
        showToast(t('toastDockReset'), { tone: 'success', duration: 1800 });
    }

    function bindDockDrag(root, badge, onClick) {
        let dragging = false;
        let moved = false;
        let sx = 0; let sy = 0; let sl = 18; let sb = 18;

        const finish = (e, trigger) => {
            if (!dragging) return;
            dragging = false;
            try { badge.releasePointerCapture(e.pointerId); } catch (_) {}
            if (moved) {
                const r = root.getBoundingClientRect();
                gmSet(KEYS.DOCK, JSON.stringify({
                    left: Math.round(r.left),
                    bottom: Math.round(window.innerHeight - r.bottom),
                }));
                updatePanelDirection();
            } else if (trigger) {
                onClick();
            }
        };

        badge.addEventListener('pointerdown', (e) => {
            if (e.button !== 0) return;
            dragging = true;
            moved = false;
            sx = e.clientX;
            sy = e.clientY;
            const r = root.getBoundingClientRect();
            sl = r.left;
            sb = window.innerHeight - r.bottom;
            try { badge.setPointerCapture(e.pointerId); } catch (_) {}
        });
        badge.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            const dx = e.clientX - sx;
            const dy = e.clientY - sy;
            if (!moved && Math.hypot(dx, dy) < 5) return;
            moved = true;
            root.style.left = `${Math.max(8, Math.min(window.innerWidth - 140, Math.round(sl + dx)))}px`;
            root.style.bottom = `${Math.max(8, Math.min(window.innerHeight - 48, Math.round(sb - dy)))}px`;
        });
        badge.addEventListener('pointerup', (e) => finish(e, true));
        badge.addEventListener('pointercancel', (e) => finish(e, false));
    }

    function openPanel() {
        if (!domBooted) return;
        if (!uiRefs) createUI();
        if (!uiRefs) return;
        detectTheme();
        syncPanelControls();
        renderHistoryUI();
        renderWhitelistUI();
        renderDiagnosticsUI();
        updateDockStatus();
        updatePanelDirection();
        uiRefs.panel.classList.add('open');
    }

    function closePanel() {
        if (uiRefs?.panel) uiRefs.panel.classList.remove('open');
    }

    function togglePanel() {
        if (!uiRefs || !uiRefs.panel.classList.contains('open')) openPanel();
        else closePanel();
    }

    function rebuildUI(keepOpen = false) {
        const wasOpen = keepOpen || Boolean(uiRefs?.panel?.classList.contains('open'));
        if (uiRefs?.root) uiRefs.root.remove();
        uiRefs = null;
        createUI();
        if (wasOpen) openPanel();
    }

    let globalUiListenersBound = false;

    function createUI() {
        if (!document.body) return;
        injectStyles();

        if (uiRefs?.root) {
            if (!document.contains(uiRefs.root)) document.body.appendChild(uiRefs.root);
            return;
        }
        const stale = document.getElementById('xqb-root');
        if (stale) stale.remove();

        const root = el('div', { id: 'xqb-root' });
        applySavedDockPos(root);

        const badgeText = el('span', { textContent: t('dockIdle') });
        const badge = el('button', {
            id: 'xqb-dock-badge',
            type: 'button',
            title: t('dockTooltip'),
        }, [
            el('span', { className: 'xqb-dock-icon' }, [svgIcon('blockNative', 15, 2.2)]),
            badgeText,
            el('span', { className: 'xqb-dock-dot' }),
        ]);

        const undoBtn = el('button', {
            type: 'button',
            className: 'xqb-icon-btn',
            title: t('undoTip'),
            'aria-label': t('undoTip'),
            onClick: () => undoLatestAction(),
        }, [svgIcon('rotateCcw', 15, 2)]);

        const closeBtn = el('button', {
            type: 'button',
            className: 'xqb-icon-btn',
            title: t('closeTip'),
            'aria-label': t('closeTip'),
            onClick: () => closePanel(),
        }, [svgIcon('x', 16, 2)]);

        const histCountBadge = el('span', { className: 'xqb-tab-badge', textContent: '0' });

        const bodyEngine = el('div');
        const bodyHistory = el('div', { style: { display: 'none' } });
        const bodySystem = el('div', { style: { display: 'none' } });

        const switchTab = (tabName) => {
            activePanelTab = tabName;
            tabEngine.classList.toggle('active', tabName === 'engine');
            tabHistory.classList.toggle('active', tabName === 'history');
            tabSystem.classList.toggle('active', tabName === 'system');
            bodyEngine.style.display = tabName === 'engine' ? 'block' : 'none';
            bodyHistory.style.display = tabName === 'history' ? 'block' : 'none';
            bodySystem.style.display = tabName === 'system' ? 'block' : 'none';
            if (tabName === 'history') renderHistoryUI();
            if (tabName === 'system') { renderWhitelistUI(); renderDiagnosticsUI(); }
        };

        const tabEngine = el('button', { type: 'button', className: 'xqb-tab', onClick: () => switchTab('engine') }, [
            svgIcon('sliders', 13, 2), ` ${t('tabEngine')}`,
        ]);
        const tabHistory = el('button', { type: 'button', className: 'xqb-tab', onClick: () => switchTab('history') }, [
            svgIcon('history', 13, 2), ` ${t('tabHistory')} `, histCountBadge,
        ]);
        const tabSystem = el('button', { type: 'button', className: 'xqb-tab', onClick: () => switchTab('system') }, [
            svgIcon('shieldCheck', 13, 2), ` ${t('tabShield')}`,
        ]);

        const updateCfg = (patch, rescan = false) => {
            config = sanitizeConfig({ ...config, ...patch });
            persistConfig();
            syncRootClasses();
            syncPanelControls();
            updateDockStatus();
            if (rescan) runFullDomScan();
        };

        // === Tab 1: Engine & UX ===
        const swEnabled = makeSwitchRow(t('swMasterTitle'), t('swMasterSub'), config.enabled, (v) => updateCfg({ enabled: v }, true), true);
        bodyEngine.appendChild(swEnabled.row);

        bodyEngine.appendChild(el('div', { className: 'xqb-section-label', textContent: t('secEngine') }));
        const modeCards = [
            { val: 'stealth', name: t('modeStealthName'), sub: t('modeStealthSub') },
            { val: 'confirm', name: t('modeConfirmName'), sub: t('modeConfirmSub') },
            { val: 'api', name: t('modeApiName'), sub: t('modeApiSub') },
        ].map((m) => el('button', {
            type: 'button',
            className: 'xqb-mode-card',
            dataset: { val: m.val },
            onClick: () => updateCfg({ engineMode: m.val }, false),
        }, [
            el('span', { className: 'xqb-mode-name', textContent: m.name }),
            el('span', { className: 'xqb-mode-sub', textContent: m.sub }),
        ]));
        bodyEngine.appendChild(el('div', { className: 'xqb-mode-grid' }, modeCards));

        bodyEngine.appendChild(el('div', { className: 'xqb-section-label', textContent: t('secAppearance') }));
        const visBtns = [
            { val: 'always', txt: t('visAlways') },
            { val: 'hover', txt: t('visHover') },
        ].map((o) => el('button', {
            type: 'button',
            className: 'xqb-seg-btn',
            dataset: { val: o.val },
            textContent: o.txt,
            onClick: () => updateCfg({ buttonVisibility: o.val }, false),
        }));
        bodyEngine.appendChild(el('div', { className: 'xqb-seg' }, visBtns));

        const iconStyleBtns = [
            { val: 'ban', txt: t('iconBan') },
            { val: 'userX', txt: t('iconUserX') },
        ].map((o) => el('button', {
            type: 'button',
            className: 'xqb-seg-btn',
            dataset: { val: o.val },
            textContent: o.txt,
            onClick: () => updateCfg({ iconStyle: o.val }, true),
        }));
        bodyEngine.appendChild(el('div', { className: 'xqb-seg' }, iconStyleBtns));

        const iconTintBtns = [
            { val: 'rose', txt: t('tintRose') },
            { val: 'neutral', txt: t('tintNeutral') },
        ].map((o) => el('button', {
            type: 'button',
            className: 'xqb-seg-btn',
            dataset: { val: o.val },
            textContent: o.txt,
            onClick: () => updateCfg({ iconTint: o.val }, false),
        }));
        bodyEngine.appendChild(el('div', { className: 'xqb-seg' }, iconTintBtns));

        const secBtns = [
            { val: 'none', txt: t('secNone') },
            { val: 'mute', txt: t('secMute') },
            { val: 'not_interested', txt: t('secNotInt') },
        ].map((o) => el('button', {
            type: 'button',
            className: 'xqb-seg-btn',
            dataset: { val: o.val },
            textContent: o.txt,
            onClick: () => updateCfg({ secondaryButton: o.val }, true),
        }));
        bodyEngine.appendChild(el('div', { className: 'xqb-seg' }, secBtns));

        bodyEngine.appendChild(el('div', { className: 'xqb-section-label', textContent: t('secSurfaces') }));
        const swTweets = makeSwitchRow(t('swTweetsTitle'), t('swTweetsSub'), config.mountTweets, (v) => updateCfg({ mountTweets: v }, true));
        const swProfile = makeSwitchRow(t('swProfileTitle'), t('swProfileSub'), config.mountProfile, (v) => updateCfg({ mountProfile: v }, true));
        const swUserCells = makeSwitchRow(t('swUserCellsTitle'), t('swUserCellsSub'), config.mountUserCells, (v) => updateCfg({ mountUserCells: v }, true));
        const swHoverCards = makeSwitchRow(t('swHoverCardsTitle'), t('swHoverCardsSub'), config.mountHoverCards, (v) => updateCfg({ mountHoverCards: v }, true));
        bodyEngine.append(swTweets.row, swProfile.row, swUserCells.row, swHoverCards.row);

        bodyEngine.appendChild(el('div', { className: 'xqb-section-label', textContent: t('secSafety') }));
        const paceBtns = [
            { val: 'instant', txt: t('paceInstant') },
            { val: 'balanced', txt: t('paceBalanced') },
            { val: 'safe', txt: t('paceSafe') },
        ].map((o) => el('button', {
            type: 'button',
            className: 'xqb-seg-btn',
            dataset: { val: o.val },
            textContent: o.txt,
            onClick: () => updateCfg({ pacing: o.val }, false),
        }));
        bodyEngine.appendChild(el('div', { className: 'xqb-seg' }, paceBtns));

        const swProtectFollow = makeSwitchRow(t('swProtectFollowTitle'), t('swProtectFollowSub'), config.protectFollowing, (v) => updateCfg({ protectFollowing: v }, false));
        const swRightMute = makeSwitchRow(t('swRightMuteTitle'), t('swRightMuteSub'), config.rightClickMute, (v) => updateCfg({ rightClickMute: v }, false));
        const swCascade = makeSwitchRow(t('swCascadeTitle'), t('swCascadeSub'), config.cascadeHideSameUser, (v) => updateCfg({ cascadeHideSameUser: v }, false));
        const swSuppressToast = makeSwitchRow(t('swSuppressToastTitle'), t('swSuppressToastSub'), config.suppressNativeToast, (v) => updateCfg({ suppressNativeToast: v }, false));
        const swHotkeys = makeSwitchRow(t('swHotkeysTitle'), t('swHotkeysSub'), config.enableHotkeys, (v) => updateCfg({ enableHotkeys: v }, false));
        bodyEngine.append(swProtectFollow.row, swRightMute.row, swCascade.row, swSuppressToast.row, swHotkeys.row);

        bodyEngine.appendChild(el('div', { className: 'xqb-kbd-bar' }, [
            el('span', { className: 'xqb-kbd-item' }, [el('span', { className: 'xqb-kbd', textContent: 'Shift+B' }), t('kbdHover')]),
            el('span', { className: 'xqb-kbd-item' }, [el('span', { className: 'xqb-kbd', textContent: 'Alt+Z' }), t('kbdUndo')]),
            el('span', { className: 'xqb-kbd-item' }, [el('span', { className: 'xqb-kbd', textContent: 'Alt+X' }), t('kbdPanel')]),
            el('span', { className: 'xqb-kbd-item' }, [el('span', { className: 'xqb-kbd', textContent: t('kbdAltClick') }), t('kbdConfirm')]),
        ]));

        // === Tab 2: Block Ledger & One-Click Unblock ===
        const statToday = el('div', { className: 'xqb-stat-num', textContent: '0' });
        const statTotal = el('div', { className: 'xqb-stat-num', textContent: '0' });
        const statNative = el('div', { className: 'xqb-stat-num', textContent: '0' });
        const statUndos = el('div', { className: 'xqb-stat-num', textContent: '0' });

        bodyHistory.appendChild(el('div', { className: 'xqb-stat-grid' }, [
            el('div', { className: 'xqb-stat-box' }, [statToday, el('div', { className: 'xqb-stat-lbl', textContent: t('statToday') })]),
            el('div', { className: 'xqb-stat-box' }, [statTotal, el('div', { className: 'xqb-stat-lbl', textContent: t('statTotal') })]),
            el('div', { className: 'xqb-stat-box' }, [statNative, el('div', { className: 'xqb-stat-lbl', textContent: t('statNative') })]),
            el('div', { className: 'xqb-stat-box' }, [statUndos, el('div', { className: 'xqb-stat-lbl', textContent: t('statUndos') })]),
        ]));

        const histSearchInput = el('input', {
            type: 'search',
            className: 'xqb-input',
            value: historySearchQuery,
            placeholder: t('phSearchHist'),
            onInput: () => {
                historySearchQuery = histSearchInput.value;
                renderHistoryUI();
            },
        });
        bodyHistory.appendChild(el('div', { className: 'xqb-search-row' }, [
            histSearchInput,
            el('button', {
                type: 'button',
                className: 'xqb-btn-sm',
                title: t('tipExportCsv'),
                onClick: exportHistoryCsv,
            }, [svgIcon('download', 13, 2), ' CSV']),
            el('button', {
                type: 'button',
                className: 'xqb-btn-sm is-danger',
                title: t('tipClearHist'),
                'aria-label': t('tipClearHist'),
                onClick: () => {
                    if (historyList.length === 0) return;
                    historyList = [];
                    persistHistory();
                    renderHistoryUI();
                    updateDockStatus();
                    showToast(t('toastHistCleared'), { tone: 'success', duration: 1800 });
                },
            }, [svgIcon('trash', 13, 2)]),
        ]));

        const histList = el('div', { className: 'xqb-hist-list' });
        bodyHistory.appendChild(histList);

        // === Tab 3: Whitelist Shield, Language & System ===
        bodySystem.appendChild(el('div', { className: 'xqb-section-label', textContent: t('secWhitelist') }));
        const wlInput = el('input', {
            type: 'text',
            className: 'xqb-input',
            placeholder: t('phWhitelist'),
            onKeydown: (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    addWhitelistHandle(wlInput.value);
                    wlInput.value = '';
                }
            },
        });
        bodySystem.appendChild(el('div', { className: 'xqb-search-row' }, [
            wlInput,
            el('button', {
                type: 'button',
                className: 'xqb-btn-sm is-primary',
                onClick: () => {
                    addWhitelistHandle(wlInput.value);
                    wlInput.value = '';
                },
            }, [svgIcon('plus', 13, 2.2), ` ${t('btnAdd')}`]),
        ]));

        const wlBox = el('div', { className: 'xqb-chip-box' });
        bodySystem.appendChild(wlBox);

        bodySystem.appendChild(el('div', { className: 'xqb-section-label', textContent: t('secLanguage') }));
        const langBtns = [
            { val: 'auto', txt: t('langAuto') },
            { val: 'en', txt: 'English' },
            { val: 'zh', txt: '简体中文' },
        ].map((o) => el('button', {
            type: 'button',
            className: 'xqb-seg-btn',
            dataset: { val: o.val },
            textContent: o.txt,
            onClick: () => {
                config = sanitizeConfig({ ...config, uiLang: o.val });
                persistConfig();
                handleLocaleRefresh(true);
            },
        }));
        bodySystem.appendChild(el('div', { className: 'xqb-seg' }, langBtns));

        bodySystem.appendChild(el('div', { className: 'xqb-section-label', textContent: t('secUiOpts') }));
        const swShowDock = makeSwitchRow(t('swShowDockTitle'), t('swShowDockSub'), config.showFloatingDock, (v) => updateCfg({ showFloatingDock: v }, false));
        const swSnippet = makeSwitchRow(t('swSnippetTitle'), t('swSnippetSub'), config.recordSnippet, (v) => updateCfg({ recordSnippet: v }, false));
        bodySystem.append(swShowDock.row, swSnippet.row);

        const fileInput = el('input', {
            type: 'file',
            accept: 'application/json,.json',
            style: { display: 'none' },
            onChange: () => {
                if (fileInput.files?.[0]) importBackupJsonFile(fileInput.files[0]);
                fileInput.value = '';
            },
        });

        bodySystem.appendChild(el('div', { className: 'xqb-section-label', textContent: t('secBackup') }));
        bodySystem.appendChild(el('div', { className: 'xqb-tool-grid' }, [
            el('button', { type: 'button', className: 'xqb-btn-sm', onClick: exportBackupJson }, [svgIcon('download', 13, 2), ` ${t('btnExportJson')}`]),
            el('button', { type: 'button', className: 'xqb-btn-sm', onClick: () => fileInput.click() }, [svgIcon('upload', 13, 2), ` ${t('btnImportJson')}`]),
            el('button', { type: 'button', className: 'xqb-btn-sm', onClick: resetDockPosition }, [svgIcon('rotateCcw', 13, 2), ` ${t('btnResetDock')}`]),
            el('button', {
                type: 'button',
                className: 'xqb-btn-sm',
                onClick: () => {
                    rateLimitUntil = 0;
                    cachedXwebRouter = null;
                    lastRouterProbeAt = 0;
                    runFullDomScan();
                    renderDiagnosticsUI();
                    updateDockStatus();
                    showToast(t('toastRescanned'), { tone: 'success', duration: 1800 });
                },
            }, [svgIcon('activity', 13, 2), ` ${t('btnRescan')}`]),
        ]));
        bodySystem.appendChild(fileInput);

        const diagBox = el('div', { className: 'xqb-diag-box' });
        bodySystem.appendChild(diagBox);

        const panel = el('div', { id: 'xqb-panel' }, [
            el('div', { className: 'xqb-p-head' }, [
                el('div', { className: 'xqb-p-brand' }, [
                    el('span', { className: 'xqb-p-logo' }, [svgIcon('blockNative', 17, 2.2)]),
                    el('div', {}, [
                        el('div', { className: 'xqb-p-title', textContent: t('appName') }),
                        el('div', { className: 'xqb-p-ver', textContent: t('appSub', { ver: VERSION }) }),
                    ]),
                ]),
                el('div', { className: 'xqb-p-head-actions' }, [undoBtn, closeBtn]),
            ]),
            el('div', { className: 'xqb-tabs' }, [tabEngine, tabHistory, tabSystem]),
            el('div', { className: 'xqb-p-body' }, [bodyEngine, bodyHistory, bodySystem]),
        ]);

        root.appendChild(panel);
        root.appendChild(badge);
        document.body.appendChild(root);

        bindDockDrag(root, badge, togglePanel);

        if (!globalUiListenersBound) {
            globalUiListenersBound = true;
            document.addEventListener('pointerdown', (e) => {
                if (!uiRefs?.panel?.classList.contains('open')) return;
                if (!uiRefs.root.contains(e.target)) closePanel();
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && uiRefs?.panel?.classList.contains('open')) closePanel();
            });
            window.addEventListener('resize', () => {
                if (!uiRefs?.root) return;
                const curLeft = parseFloat(uiRefs.root.style.left);
                const curBottom = parseFloat(uiRefs.root.style.bottom);
                if (Number.isFinite(curLeft)) uiRefs.root.style.left = `${Math.max(8, Math.min(window.innerWidth - 140, curLeft))}px`;
                if (Number.isFinite(curBottom)) uiRefs.root.style.bottom = `${Math.max(8, Math.min(window.innerHeight - 48, curBottom))}px`;
                updatePanelDirection();
            });
        }

        uiRefs = {
            root,
            badge,
            badgeText,
            panel,
            undoBtn,
            histCountBadge,
            swEnabled: swEnabled.input,
            swTweets: swTweets.input,
            swProfile: swProfile.input,
            swUserCells: swUserCells.input,
            swHoverCards: swHoverCards.input,
            swProtectFollow: swProtectFollow.input,
            swRightMute: swRightMute.input,
            swCascade: swCascade.input,
            swSuppressToast: swSuppressToast.input,
            swHotkeys: swHotkeys.input,
            swShowDock: swShowDock.input,
            swSnippet: swSnippet.input,
            modeCards,
            visBtns,
            iconStyleBtns,
            iconTintBtns,
            secBtns,
            paceBtns,
            langBtns,
            histList,
            statToday,
            statTotal,
            statNative,
            statUndos,
            wlBox,
            diagBox,
        };

        switchTab(activePanelTab);
        syncRootClasses();
        syncPanelControls();
        renderHistoryUI();
        renderWhitelistUI();
        renderDiagnosticsUI();
        updateDockStatus();
    }

    /* =========================================================================
     * 13. SPA Route Watcher, Cross-Tab Sync, Userscript Menu & Safe Boot
     * ========================================================================= */

    function installCrossTabSync() {
        if (typeof GM_addValueChangeListener !== 'function') return;
        const unwrap = (val) => {
            if (!val) return null;
            let parsed = val;
            if (typeof val === 'string') {
                try { parsed = JSON.parse(val); } catch (_) { return null; }
            }
            if (parsed && parsed.__tab === TAB_ID) return null;
            return parsed && parsed.data !== undefined ? parsed.data : parsed;
        };

        try {
            GM_addValueChangeListener(KEYS.CONFIG, (_k, _o, nv) => {
                const next = unwrap(nv);
                if (!next) return;
                const prevLang = config.uiLang;
                const prevResolved = resolveUiLocale();
                config = sanitizeConfig(next);
                if (prevLang !== config.uiLang || prevResolved !== resolveUiLocale()) {
                    handleLocaleRefresh(false);
                } else {
                    syncRootClasses();
                    syncPanelControls();
                    updateDockStatus();
                    runFullDomScan();
                }
            });
            GM_addValueChangeListener(KEYS.HISTORY, (_k, _o, nv) => {
                const next = unwrap(nv);
                if (!Array.isArray(next)) return;
                historyList = sanitizeHistory(next);
                renderHistoryUI();
                updateDockStatus();
            });
            GM_addValueChangeListener(KEYS.WHITELIST, (_k, _o, nv) => {
                const next = unwrap(nv);
                if (!Array.isArray(next)) return;
                whitelist = sanitizeWhitelist(next);
                whitelistSet = new Set(whitelist.map((h) => h.toLowerCase()));
                renderWhitelistUI();
                runFullDomScan();
            });
            GM_addValueChangeListener(KEYS.STATS, (_k, _o, nv) => {
                const next = unwrap(nv);
                if (!next) return;
                stats = sanitizeStats(next);
                renderHistoryUI();
                updateDockStatus();
            });
        } catch (_) {}
    }

    function installSpaRouteWatcher() {
        let lastHref = location.href;
        const onNav = () => {
            lastHref = location.href;
            setTimeout(() => scheduleScan(true), 120);
            setTimeout(() => scheduleScan(true), 480);
            setTimeout(() => scheduleScan(true), 1200);
        };
        try {
            const hist = win.history || history;
            const origPush = hist.pushState;
            const origReplace = hist.replaceState;
            if (typeof origPush === 'function' && !origPush.__xqbWrapped) {
                const wrappedPush = function () {
                    const r = origPush.apply(this, arguments);
                    onNav();
                    return r;
                };
                wrappedPush.__xqbWrapped = true;
                hist.pushState = wrappedPush;
            }
            if (typeof origReplace === 'function' && !origReplace.__xqbWrapped) {
                const wrappedReplace = function () {
                    const r = origReplace.apply(this, arguments);
                    onNav();
                    return r;
                };
                wrappedReplace.__xqbWrapped = true;
                hist.replaceState = wrappedReplace;
            }
            window.addEventListener('popstate', onNav);
            setInterval(() => {
                if (location.href !== lastHref) onNav();
            }, 600);
        } catch (_) {}
    }

    let registeredMenuIds = [];
    let menuRegisteredOnce = false;
    let lastResolvedLocale = resolveUiLocale();
    let languageWatcherBound = false;

    function unregisterTampermonkeyMenu() {
        if (typeof GM_unregisterMenuCommand !== 'function') {
            registeredMenuIds = [];
            return;
        }
        for (const id of registeredMenuIds) {
            try {
                if (id !== undefined && id !== null) GM_unregisterMenuCommand(id);
            } catch (_) {}
        }
        registeredMenuIds = [];
    }

    function registerTampermonkeyMenu() {
        if (typeof GM_registerMenuCommand !== 'function') return;
        if (menuRegisteredOnce && typeof GM_unregisterMenuCommand !== 'function') return;
        unregisterTampermonkeyMenu();
        menuRegisteredOnce = true;

        const add = (label, handler) => {
            try {
                const id = GM_registerMenuCommand(label, handler);
                if (id !== undefined && id !== null) registeredMenuIds.push(id);
            } catch (_) {}
        };

        add(t('menuOpenPanel'), () => openPanel());
        add(t('menuUndo'), () => undoLatestAction());
        add(t('menuCycleMode'), () => {
            const order = ['stealth', 'confirm', 'api'];
            const next = order[(order.indexOf(config.engineMode) + 1) % order.length];
            config.engineMode = next;
            persistConfig();
            syncPanelControls();
            const labels = {
                stealth: t('modeStealthName'),
                confirm: t('modeConfirmName'),
                api: t('modeApiName'),
            };
            showToast(t('toastModeSwitched', { mode: labels[next] }), { tone: 'success', duration: 2200 });
        });
        add(t('menuResetDock'), () => resetDockPosition());
        add(t('menuCheckUpdates'), () => checkForScriptUpdates());
    }

    let updateCheckInFlight = false;

    function compareSemverStrings(a, b) {
        const pa = String(a || '').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
        const pb = String(b || '').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
        const len = Math.max(pa.length, pb.length, 3);
        for (let i = 0; i < len; i++) {
            const va = pa[i] || 0;
            const vb = pb[i] || 0;
            if (va !== vb) return va > vb ? 1 : -1;
        }
        return 0;
    }

    function parseRemoteUserscriptVersion(sourceText) {
        if (typeof sourceText !== 'string' || !sourceText) return null;
        const match = sourceText.slice(0, 4096).match(/^\s*\/\/\s*@version\s+v?(\d+(?:\.\d+){1,3})\b/mi);
        return match ? match[1] : null;
    }

    function checkForScriptUpdates() {
        if (updateCheckInFlight) {
            showToast(t('updateChecking'), { tone: 'normal', duration: 1800 });
            return;
        }
        if (typeof GM_xmlhttpRequest !== 'function') {
            showToast(t('updateUnsupported'), {
                tone: 'warn',
                duration: 6000,
                actionLabel: t('updateActionGitHub'),
                actionHref: UPDATE_HOMEPAGE_URL,
            });
            return;
        }
        updateCheckInFlight = true;
        showToast(t('updateChecking'), { tone: 'normal', duration: 2200 });
        try {
            GM_xmlhttpRequest({
                method: 'GET',
                url: `${UPDATE_SCRIPT_URL}?t=${Date.now()}`,
                timeout: 10000,
                headers: { 'Cache-Control': 'no-cache' },
                onload(resp) {
                    updateCheckInFlight = false;
                    const remoteVer = (resp && resp.status >= 200 && resp.status < 300)
                        ? parseRemoteUserscriptVersion(resp.responseText)
                        : null;
                    if (!remoteVer) {
                        showToast(t('updateFailed'), {
                            tone: 'warn',
                            duration: 5000,
                            actionLabel: t('updateActionGitHub'),
                            actionHref: UPDATE_HOMEPAGE_URL,
                        });
                        return;
                    }
                    if (compareSemverStrings(remoteVer, VERSION) > 0) {
                        showToast(t('updateAvailable', { latest: remoteVer, current: VERSION }), {
                            tone: 'success',
                            duration: 9000,
                            actionLabel: t('updateActionNow'),
                            actionHref: UPDATE_SCRIPT_URL,
                        });
                    } else {
                        showToast(t('updateUpToDate', { ver: VERSION }), { tone: 'success', duration: 2800 });
                    }
                },
                onerror() {
                    updateCheckInFlight = false;
                    showToast(t('updateFailed'), {
                        tone: 'warn',
                        duration: 5000,
                        actionLabel: t('updateActionGitHub'),
                        actionHref: UPDATE_HOMEPAGE_URL,
                    });
                },
                ontimeout() {
                    updateCheckInFlight = false;
                    showToast(t('updateFailed'), {
                        tone: 'warn',
                        duration: 5000,
                        actionLabel: t('updateActionGitHub'),
                        actionHref: UPDATE_HOMEPAGE_URL,
                    });
                },
            });
        } catch (_) {
            updateCheckInFlight = false;
            showToast(t('updateFailed'), { tone: 'warn', duration: 4000 });
        }
    }

    function handleLocaleRefresh(keepOpen = false) {
        lastResolvedLocale = resolveUiLocale();
        registerTampermonkeyMenu();
        if (domBooted) {
            rebuildUI(keepOpen);
            runFullDomScan();
        }
    }

    function installLanguageWatcher() {
        if (languageWatcherBound) return;
        languageWatcherBound = true;
        const syncAutoLocale = () => {
            if (config.uiLang !== 'auto') return;
            const nextLocale = resolveUiLocale();
            if (nextLocale === lastResolvedLocale) return;
            handleLocaleRefresh(false);
        };
        window.addEventListener('languagechange', syncAutoLocale);
        if (typeof MutationObserver === 'function' && document.documentElement) {
            try {
                const langObserver = new MutationObserver(syncAutoLocale);
                langObserver.observe(document.documentElement, {
                    attributes: true,
                    attributeFilter: ['lang', 'data-app-language'],
                });
            } catch (_) {}
        }
    }

    function bootDomLayer() {
        if (domBooted) return;
        if (!document.body) return;
        domBooted = true;
        lastResolvedLocale = resolveUiLocale();

        detectSiteStack();
        detectTheme();
        injectStyles();
        createUI();
        startDomObserver();
        installKeyboardShortcuts();
        installSpaRouteWatcher();
        installCrossTabSync();
        installLanguageWatcher();
        registerTampermonkeyMenu();

        runFullDomScan();
        setTimeout(() => runFullDomScan(), 600);
        setTimeout(() => runFullDomScan(), 1800);
        setTimeout(() => runFullDomScan(), 3500);

        setInterval(() => {
            if (rateLimitUntil > 0) {
                if (Date.now() >= rateLimitUntil) rateLimitUntil = 0;
                updateDockStatus();
            }
        }, 1000);
    }

    // 1. Install read-only network observer at document-start before initial timeline hydration
    installPassiveNetworkObserver();

    // 2. Boot DOM injection layer once body is available
    if (document.body) {
        bootDomLayer();
    } else {
        document.addEventListener('DOMContentLoaded', bootDomLayer, { once: true });
        const bootPoll = setInterval(() => {
            if (document.body) {
                clearInterval(bootPoll);
                bootDomLayer();
            }
        }, 30);
    }
})();
