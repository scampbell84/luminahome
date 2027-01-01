export type ReleaseChangeType = 'major' | 'feature' | 'fix';

export interface VersioningPolicyTier {
  type: ReleaseChangeType;
  label: string;
  pattern: string;
  incrementExample: string;
  summary: string;
}

export const VERSIONING_POLICY: Record<ReleaseChangeType, VersioningPolicyTier> = {
  major: {
    type: 'major',
    label: 'Major Release',
    pattern: 'X.0.0',
    incrementExample: '1.x.x',
    summary: 'Appearance overhauls, architectural shifts, or multiple major new features shipped together.',
  },
  feature: {
    type: 'feature',
    label: 'Feature & Improvement',
    pattern: 'x.Y.0',
    incrementExample: 'x.1.x',
    summary: 'New features, capabilities, widgets, or meaningful improvements to existing screens.',
  },
  fix: {
    type: 'fix',
    label: 'Minor Change & Fix',
    pattern: 'x.y.Z',
    incrementExample: 'x.x.1',
    summary: 'Bug fixes, layout spacing refinements, reliability patches, and minor polish updates.',
  },
};

export interface ReleaseNote {
  version: string;
  releaseDate: string;
  changeType: ReleaseChangeType;
  title: string;
  isCurrent?: boolean;
  highlights: string[];
  details: string[];
}

export const APP_VERSION = '4.2.0';

export const RELEASE_NOTES: ReleaseNote[] = [
  {
    version: 'v4.2.0',
    releaseDate: 'January 2027',
    changeType: 'feature',
    title: 'Touch-Friendly Top Widget Toggles in Home Layout Builder',
    isCurrent: true,
    highlights: [
      'Replaced small eye icon buttons inside Layout Grid card headers with large 48px touch-friendly toggle switches at the top of the Home Layout Builder',
      'Added live visible-widget count and clear Hidden badges on disabled layout cards while keeping card headers dedicated to dragging',
    ],
    details: [
      'Top Widget Visibility Bar: Every Home dashboard widget can now be toggled on or off from a generous, jewel-toned switch grid directly inside the Home Layout Builder header instead of tapping tiny icons inside draggable cards.',
      'Cleaner Drag Handles: Removed the eye icons from grid card headers so dragging and resizing widgets on a wall touchscreen never accidentally conflicts with visibility toggles.',
    ],
  },
  {
    version: 'v4.1.0',
    releaseDate: 'January 2027',
    changeType: 'feature',
    title: 'Automated Semantic Release Scripts & Versioning Policy',
    isCurrent: false,
    highlights: [
      'Added one-command npm release scripts (release:major, release:feature, release:fix) that increment versions and update release notes automatically',
      'Added strict version synchronization checks in the build pipeline and a new version:check command',
      'Added VERSIONING.md documenting the mandatory per-change 3-tier versioning rule',
    ],
    details: [
      'Automated Release Bumper: Running npm run release:major, release:feature, or release:fix increments the semantic version in src/constants/version.ts, prepends a classified release note entry, syncs package.json, and regenerates all version.json artifacts in one step.',
      'Build-Time Sync Guard: generate-version.cjs now automatically syncs package.json and verifies that APP_VERSION and the latest classified changelog entry stay in lockstep on every build.',
    ],
  },
  {
    version: 'v4.0.0',
    releaseDate: 'December 2026',
    changeType: 'major',
    title: 'Liquid Glass Calendar & Modals, Tonight’s Dinner Widget & Strict Semantic Versioning',
    isCurrent: false,
    highlights: [
      'Continuously scrollable multi-month Full Calendar that always opens centered on the current month, with live search and collapsible calendar source filters',
      'Cohesive Apple Liquid Glass and jewel-tone iconography refresh across the Calendar screen, Daily Briefing, Create Event, and Weather Details popups',
      'New Tonight’s Dinner Home widget showing tonight’s meal, prep notes, and unchecked grocery count with one-tap navigation to Kitchen',
      'Daily Briefing now incorporates tonight’s dinner plan and grocery status in both the on-screen card and spoken audio summary',
      'Strict 3-tier semantic versioning policy incrementing on every change: Major (1.x.x), Feature (x.1.x), and Minor Change / Fix (x.x.1)',
    ],
    details: [
      'Scrollable Liquid Glass Calendar: Browse seamlessly across months in a continuous vertical calendar stream that always defaults to the current month, complete with live keyword search, toggleable calendar feed filters, and refreshed glass Day & Event detail sheets.',
      'Unified Glass Popups & Daily Meals: Rebuilt Daily Briefing, Quick Event / Reminder creation, and Weather Details sheets with cohesive tinted glass badges and surfaced Tonight’s Dinner plus grocery counts inside Daily Briefing.',
      'Minimal Tonight’s Dinner Widget: Added a compact, toggleable Home grid card displaying tonight’s planned dinner (with lunch or tomorrow fallback) while keeping the wall display clean and free of extra floating chrome.',
      'Strict Semantic Versioning Policy: Every code change now increments the version according to its classification—Major (X.0.0) for appearance overhauls or multi-feature releases, Feature (x.Y.0) for new capabilities or improvements, and Fix (x.y.Z) for bug fixes and minor tweaks.',
    ],
  },
  {
    version: 'v3.11.0',
    releaseDate: 'December 2026',
    changeType: 'feature',
    title: 'Cohesive Apple Jewel-Tone Tinted Glass Iconography Across Every Screen',
    isCurrent: false,
    highlights: [
      'Introduced refined Apple jewel-tone tinted glass icon badges across Countdowns, Home Bar, Widgets, Settings, Kitchen, Weather, and Phone Companion',
      'Auto-matched semantic colors for every countdown icon meaning (e.g., Heart rose, Gift violet, Flight sky, Cake fuchsia, Trophy gold)',
      'Centralized static Tailwind jewel-tone registry ensuring luminous, calm readability in both bright kitchens and dark rooms',
    ],
    details: [
      'Unified Icon Color Language: Replaced flat monochrome icon accents with soft translucent glass badges paired with luminous jewel-toned strokes across every primary screen, widget header, settings section, and companion control.',
      'Meaning-Matched Countdowns: Countdown cards automatically pair each milestone icon with its semantic color tone so birthdays, vacations, anniversaries, and holidays read at a glance.',
    ],
  },
  {
    version: 'v3.10.0',
    releaseDate: 'December 2026',
    changeType: 'feature',
    title: '54-Preset 4K Wallpaper Library, Category Shuffling & Weather/Sun Dynamic Backdrops',
    isCurrent: false,
    highlights: [
      'Expanded 4K wallpaper presets to 54 curated landscapes grouped into distinct categories (Mountains, Ocean & Coast, Forest & Nature, Desert & Canyon, Aurora & Night Sky, City & Architecture, Minimal & Abstract)',
      'Flexible playback modes: lock a single wallpaper, shuffle within a chosen category, or shuffle across all categories on wide intervals (1 hour, 12 hours, or daily)',
      'New Weather & Time-of-Day dynamic wallpaper mode adapting automatically to live outdoor conditions and local sunrise/sunset phases',
    ],
    details: [
      'Categorized 4K Preset Gallery: Browse and pick wallpapers by mood or let Lumina Home rotate gently every 1 hour, 12 hours, or once a day without distracting frequent changes.',
      'Live Atmosphere & Sunrise/Sunset Matching: Automatically pairs clear dawn, golden hour, sunny midday, overcast drizzle, rain, snow, and starlit night backdrops with real local weather and sun position.',
    ],
  },
  {
    version: 'v3.9.2',
    releaseDate: 'December 2026',
    changeType: 'fix',
    title: 'Home Dashboard Adaptive Grid Scaling & Streamlined Header Spacing',
    isCurrent: false,
    highlights: [
      'Reworked Home dashboard 12-column grid scaling so widgets fill available wall display space cleanly without clipping or misalignment',
      'Removed the redundant "New Event" button from the Home Schedule widget header for a calmer wall view',
      'Improved vertical rhythm and spacing across Clock, Weather, Calendar Agenda, and Countdowns',
    ],
    details: [
      'Responsive Wall Scaling: Rebalanced grid row heights, container padding, and flex overflow rules so 16:9 wall monitors and touchscreens align cleanly edge to edge.',
      'Cleaner Schedule Header: Removed the floating New Event button from the ambient Home screen while keeping quick event creation readily accessible in the full Calendar screen and Phone Companion.',
    ],
  },
  {
    version: 'v3.9.1',
    releaseDate: 'December 2026',
    changeType: 'fix',
    title: 'Network & Phone Companion Settings Tab & Dev Server Reliability Fix',
    isCurrent: false,
    highlights: [
      'Added a dedicated Network & Companion section in Settings displaying live device IP addresses, QR code, and direct Phone Companion access instructions',
      'Resolved a dev server startup syntax error so the Express and Vite server boots cleanly on port 3000',
    ],
    details: [
      'Dedicated Connectivity Surface: Surfaced local Wi-Fi URLs, scannable QR pairing, and live sync status directly under Settings → Network & Companion.',
      'Startup Reliability: Fixed an import/syntax issue preventing the development server from binding cleanly during startup.',
    ],
  },
  {
    version: 'v3.9.0',
    releaseDate: 'December 2026',
    changeType: 'major',
    title: 'Apple HIG Redesign, Dedicated Weather & Kitchen Screens, and Rebuilt Phone Companion',
    isCurrent: false,
    highlights: [
      'Complete Apple Human Interface Guidelines visual refresh across every screen: Home dashboard, Floating Liquid Glass Dock, Calendar, Weather, Kitchen, Rewards, Settings, Screen Saver, Party Mode, and Phone Companion',
      'New Kitchen & Household screen with a Monday–Sunday Weekly Meal Planner, aisle-grouped Shared Grocery List, and synchronized Multi-Kitchen Timers with an ambient floating timer pill across all screens',
      'New full-screen Apple Weather experience with dynamic sky backdrops, hourly & 10-day drill-down charts, interactive key-free live precipitation radar & animated wind map, and full atmospheric metrics (UV, humidity, sunrise/sunset, dew point, pressure, visibility, AQI, moon phase)',
      'Customizable Home Bar screen toggles in Settings (Home, Calendar, and Settings shown by default on new installs; toggle Weather, Kitchen, Rewards, Advent, Home Assistant, Music, Party, and Screen Saver anytime)',
      'Rebuilt Local Wi-Fi Phone Companion (/remote) with Apple HIG styling and full live editing for groceries, weekly meals, kitchen timers, calendar events, home reminders, Home Bar toggles, auto-dimming, and remote keyboard',
    ],
    details: [
      'Unified Apple Liquid Glass Craft: Harmonized materials, typography, tabular numerals, calm unified sky accent tint, and 44px+ touch targets across Home, Calendar, Rewards, Settings, StandBy Screen Saver, Party Mode, and Phone Companion.',
      'Kitchen & Household Hub: Plan breakfast, lunch, and dinner across Monday–Sunday, maintain a shared grocery list organized by supermarket aisle with instant check-off, and run multiple named cooking timers synchronized in real time between the wall display and every phone on Wi-Fi—complete with a gentle chime and floating top-right banner.',
      'Dedicated Full-Screen Weather & Live Maps: Explore current conditions, hourly and 10-day forecasts, expandable day-detail sheets with temperature/precipitation/wind charts, and interactive live RainViewer precipitation radar plus animated wind vector particle maps requiring zero API keys.',
      'Full-Control Phone Companion (/remote): Manage day-to-day household content directly from your phone or laptop on home Wi-Fi—add groceries, update tonight’s dinner, start/pause timers, create wall calendar events, check off reminders, toggle Home Bar screens, and type into the Raspberry Pi display with instant SSE sync.',
    ],
  },
  {
    version: 'v3.8.0',
    releaseDate: 'December 2026',
    changeType: 'feature',
    title: 'Ambient Home Polish, Floating Live Now Playing, Phone Companion & Smart Auto-Dimming',
    isCurrent: false,
    highlights: [
      'Subtle floating frosted-glass Live Now Playing bar on the Home screen powered directly by Music Assistant (port 8095), appearing only while music is actively playing',
      'Upgraded /remote into a 3-tab Local Wi-Fi Phone Companion (Remote, Quick Settings, Keyboard) for switching wall views, modes, brightness, and settings from your phone',
      'Smart Day, Evening & Night Auto-Dimming schedule that automatically softens wall display brightness across the day with manual override',
      'Cleaner minimal ambient Home dashboard (removed duplicate top-right Party Mode pill and softened Daily Briefing trigger)',
      'Music Assistant v2.7+ Long-Lived Access Token support, active queue & live radio stream detection, and instant Live Now Playing connection tester in Settings',
    ],
    details: [
      'Floating Glass Live Now Playing Bar: Connects directly to Music Assistant on port 8095 (supporting both active player queues, speaker groups, and live radio streams) with album art, animated equalizer indicator, Previous/Play-Pause/Next buttons, and one-tap jump to the full Music Assistant tab.',
      'Local Wi-Fi Phone Companion (/remote): Manage Lumina Home effortlessly from your phone or laptop on home Wi-Fi without fiddling at the wall screen—live wall screen switcher, Screen Saver, Party Mode, Daily Briefing, Now Playing controls, live brightness slider, auto-dimming & tab toggles, and full Raspberry Pi remote keyboard.',
      'Smart Day / Evening / Night Auto-Dimming: Configure custom Day, Evening, and Night start times and brightness levels (with instant live sync between phone companion and full Display Settings) so the wall display stays crisp by morning and gentle at night.',
      'Instant Sync via Live Wall Events: Changes saved from the phone companion or Settings push immediately to the wall display over local server-sent events with zero manual refreshes.',
    ],
  },
  {
    version: 'v3.7.0',
    releaseDate: 'December 2026',
    changeType: 'feature',
    title: 'Home Assistant & Music Assistant Tabs, System Pi OS Keyboard & Resilient Briefings',
    isCurrent: false,
    highlights: [
      'Dedicated full-screen Home Assistant and Music Assistant tabs in the bottom navigation bar with direct port 8095 Music Assistant support',
      'Unobstructed embedded dashboards (removed floating controls overlay; tap the active tab or bottom tray refresh icon anytime to reload)',
      'System-level Raspberry Pi OS keyboard integration auto-detecting Wayland and X11 with a dedicated icon in the bottom system tray',
      'Local Wi-Fi credential typing & QR companion inside Home Assistant Settings for effortless login entry inside embedded frames',
      'Upgraded Daily Smart Briefing AI integration with graceful offline fallback and automatic billing/quota cooldown',
    ],
    details: [
      'Dedicated Home Assistant & Music Assistant Tabs: Separated Home Assistant and Music Assistant into clean full-screen bottom-bar tabs, connecting Music Assistant directly on port 8095 to avoid Home Assistant Ingress 401 iframe blocks.',
      'System-Level Raspberry Pi Input: Auto-detects Wayland and X11 desktop sessions on Raspberry Pi to launch native OS keyboard overlays and inject keystrokes reliably into cross-origin login screens, accessible from a compact icon in the bottom system tray.',
      'Centralized Setup & Typing Tools: Consolidated Home Assistant URL, Music Assistant URL, Pi OS keyboard controls, and the Local Wi-Fi QR code inside Settings → Home Assistant.',
      'Resilient Daily Briefings: Migrated briefing synthesis to the modern Gemini Interactions API with automatic local template fallback and rate-limit/billing cooldown to keep logs clean.',
    ],
  },
  {
    version: 'v3.6.0',
    releaseDate: 'December 2026',
    changeType: 'feature',
    title: 'Interactive Starlit Winter Village Advent Calendar',
    isCurrent: false,
    highlights: [
      'New 24-door Interactive Advent Calendar screen (Dec 1 to Christmas Eve) with strict local calendar date-locking',
      'Starlit Winter Village & Aurora visual theme with falling snow, twinkling stars, northern lights, and gliding sleigh animations',
      '24 curated kid-friendly Christmas jokes (tap-to-reveal punchlines), interactive multiple-choice trivia, riddles, and festive fun facts',
      'Synthesized festive sleigh-bell chimes on door open and playful wooden knock feedback when tapping locked future doors',
      'Manual Advent Calendar Settings tab: show/hide bottom menu tab, switch scrambled vs sequential 1–24 layout, toggle animations/sound, Parent Preview Mode, and Reset Doors',
    ],
    details: [
      'Strict Local Date Unlocking: Each door (1–24) only opens on or after the matching day in December, refreshing automatically across midnight turnover with friendly sleep countdowns for future dates.',
      'Offline-Ready Holiday Library: All 24 days of Christmas jokes, 3-choice trivia quizzes with explanations, holiday riddles, and festive fun facts are built directly into the app for zero-latency offline use on Raspberry Pi.',
      'Manual Settings Toggle: Parents control whether the Advent tab appears in the bottom navigation bar directly from Settings > Advent Calendar, alongside a Parent Preview toggle for testing any door anytime.',
    ],
  },
  {
    version: 'v3.5.3',
    releaseDate: 'November 2026',
    changeType: 'fix',
    title: 'Raspberry Pi Configuration Protection, Auto-Recovery & Atomic Storage',
    isCurrent: false,
    highlights: [
      'Automatic Multi-Path Config Recovery: detects and restores custom children, star banks, and custom tasks from Raspberry Pi backups',
      'Deep Lossless Merging: user children profiles, star banks, custom tasks, and audit logs are never overwritten by factory defaults on update',
      'Crash-Proof Atomic Writes: writes configuration to temporary file before atomic rename to eliminate file corruption during service restarts',
      'Dual-Path Storage Mirroring: automatically keeps ~/.luminahome/config.json and data/config.json synchronized',
      'Data Safety & Backups Center: dedicated UI in Reward Chart Settings with snapshot previews, 1-click restore, and JSON export/import',
      'Hardened Update Scripts: update.sh now automatically takes pre-update snapshots to protect all settings during git pull and rebuild',
    ],
    details: [
      'Automated Multi-Path Recovery: When booting up, Lumina Home now inspects ~/.luminahome, /home/pi/.luminahome, data/config.json, and temporary update directories. If your chart previously reset to default Leo/Mia, the server automatically recovers your custom children, stars, and tasks.',
      'Lossless Schema Migration: Added dedicated deep merge validation for RewardConfig ensuring new schema fields are safely incorporated without discarding existing family data.',
      'Crash-Proof Atomic Saving: saveConfig() now writes to a temporary buffer with fsync before atomic file replacement, preventing partial write corruption during power interruptions or systemctl restarts.',
      'Data Safety & Backups Tab: New panel in Reward Chart Settings allowing parents to view all historical snapshots on the device, restore previous states with one click, and export/import JSON backups.',
    ],
  },
  {
    version: 'v3.5.2',
    releaseDate: 'November 2026',
    changeType: 'fix',
    title: 'UK Met Office High-Resolution Weather & Countdown Day Rounding',
    isCurrent: false,
    highlights: [
      'UK Met Office UKV (2km) convective model integration matching official UK Met Office forecasts',
      'Automatic UK coordinate detection: seamlessly routes British & Irish coordinates to UK Met Office models',
      'Forecasting Model Selector in Admin Settings: choose between UK Met Office, Apple Weather ECMWF, DWD ICON, NOAA GFS, or Best Match',
      'Transparent meteorological attribution badge in detailed weather conditions modal',
      'Event Countdowns: always rounds up to the closest full day (e.g., tomorrow displays as 1 day remaining)',
      'Date-only countdown creation: streamlined interface with date-focused picker',
    ],
    details: [
      'UK Met Office Convective Model: Open-Meteo now queries the official UK Met Office UKV 2km regional model (ukmo_seamless) for locations in the UK and Ireland, resolving microclimates and rainfall bands that global models smooth over.',
      'Custom Model Selection: Added dedicated model selection in Settings > Weather allowing users to switch between the Met Office model, ECMWF IFS (Apple Weather backbone), DWD ICON, NOAA GFS, or automatic smart routing.',
      'Attribution Badges: Detailed weather modal now displays the active meteorological source and model for full transparency.',
      'Full Day Rounding: Event countdowns now always round up to the closest full day remaining, ensuring upcoming events tomorrow accurately display "1 day remaining" across widgets and morning/evening household briefings.',
    ],
  },
  {
    version: 'v3.5.1',
    releaseDate: 'October 2026',
    changeType: 'fix',
    title: 'Per-Child Task Assignments, Centralized Weekly Tasks & Kiosk Streamlining',
    isCurrent: false,
    highlights: [
      'Per-task child assignment toggles in Settings allowing tasks to be assigned to specific children or all children',
      'New tasks (both suggested and custom) automatically default to being assigned to all children',
      'Centralized task setup in the Reward Chart settings menu with dedicated "Add Daily Habit" and "Add Weekly Task" actions',
      'Kiosk display streamlining: removed task editing controls from the chart screen with direct shortcut to Chart Settings',
      'Task Detail popup overlay: tap any habit or weekly task to view full details, descriptions, and assigned children',
      'Hidden Parental Audit Log tab in Reward Settings tracking all star earnings, redemptions, timestamps, and approving parent',
      'Expanded fun child profile emojis including delicious food items (donuts, pizza, tacos, ice cream, cupcakes, burgers)',
    ],
    details: [
      'Granular Child Assignment Controls: Parents can now customize which child receives which task via interactive child avatar toggle pills on each task card in Settings. Tasks can be set to all children with one tap or selectively restricted to individual children.',
      'Centralized Task Management: Moved all task configuration out of the kiosk chart screen into the Admin Dashboard Reward Chart Settings tab to prevent children from accidentally editing habits on the wall display.',
      'Interactive Task Details Modal: Tapping any truncated or long task title anywhere on the reward chart opens a clean, readable popup overlay displaying category, star value, full description, and per-child progress.',
      'Security & Audit Trail: The new hidden Audit Log tab logs every star awarded and reward redeemed with precise timestamps, child involved, and which parent approved the transaction.',
      'Expanded Avatar Emojis: Added a delightful collection of food emojis (🍩 Donuts, 🍕 Pizza, 🌮 Tacos, 🍦 Ice Cream, 🧁 Cupcakes, 🍔 Burgers) to personalize each child\'s profile on the chart.',
    ],
  },
  {
    version: 'v3.5.0',
    releaseDate: 'October 2026',
    changeType: 'feature',
    title: 'Interactive Multi-Child Reward Chart, Star Bank & Reward Shop',
    isCurrent: false,
    highlights: [
      'Dedicated Child\'s Reward Chart screen accessible directly from the persistent bottom menu bar',
      'Multi-child tracking with customized profiles, color themes, and vibrant emoji avatars',
      'Adaptive 50/50 dual-child split screen layout with smooth vertical scrolling for three or more children',
      'Glanceable Home Screen Star Bank widget complication showing live star totals for each child',
      'Interactive star earning with gentle audio chimes and sparkling burst celebration effects',
      'Confirmation safety dialog before unmarking stars to prevent accidental clearing',
      'Star Bank economy with customizable Reward Shop where children can redeem stars for treats and privileges',
      'Parent PIN protection to authorize reward spending and protect family settings',
      'Curated library of 25+ suggested tasks across Chores, Learning, Health, Morning Routines, and Good Behaviour',
      'Flexible Weekly Tasks for any-day completion alongside daily habit tracking across Week and Month views',
    ],
    details: [
      'Dedicated Reward Chart Kiosk Screen: Full-featured motivation and habit-tracking screen accessible via the bottom menu dock. Designed for kitchen and hallway wall displays to motivate children through positive visual reinforcement.',
      'Split Kiosk Layout: When two children are configured, the screen divides into an elegant 50/50 split view. If more children are added, the view smoothly enables vertical scrolling so every child has equal prominence.',
      'Home Screen Widget: Added a persistent Star Bank complication to the main dashboard displaying each child\'s avatar, name, and total earned stars with direct one-tap jump to the Reward Chart.',
      'Star Bank & Reward Shop: Stars collected from completing tasks accumulate in a personal star bank. Children can spend saved stars in the customizable Reward Shop on items with variable star costs.',
      'Parental PIN & Anti-Tamper Security: Reward redemptions require entering a 4-digit parental PIN, and tapping an already awarded star requires parental confirmation before removal.',
      'Suggested Task Library: Over 25 pre-configured tasks categorized by Chores, Learning, Health, Morning Routines, and Good Behaviour, with full support for custom tasks and variable star values (1 to 10 stars).',
    ],
  },
  {
    version: 'v3.4.1',
    releaseDate: 'October 2026',
    changeType: 'fix',
    title: 'Support for Modern Apple Photos iCloud Shared Albums (photos.icloud.com)',
    isCurrent: false,
    highlights: [
      'Added full support for modern Apple Photos shared links (photos.icloud.com/shared/album/... and share.icloud.com/photos/...) alongside legacy shared streams',
      'Implemented automated CloudKit share resolution with anonymous token authentication and batch query pagination',
      'Tested and verified with live Apple Photos albums, loading up to hundreds of full-resolution (2048px) photos seamlessly',
      'Works instantly in Home Wallpapers, Ambient Screen Saver, and Party Celebration Mode',
    ],
    details: [
      'Modern Apple CloudKit Photos Architecture: Apple introduced a new web sharing structure (photos.icloud.com/shared/album/<shortGUID>/) using CloudKit CPLAssetAndMaster records instead of the legacy pXX-sharedstreams partition endpoint. Lumina Home now natively resolves both sharing architectures automatically.',
      'Intelligent Bidirectional Resolver: The album parser automatically detects whether a link is a legacy sharedstream URL (#B...) or a modern CloudKit shortGUID token, resolving tokens, anonymous public access keys, and zone IDs dynamically.',
      'High-Resolution Image Extraction: Retrieves 2048px medium JPEG derivatives directly from Apple CDN with full thumbnail generation, base64 filename decoding, and multi-page pagination for large family photo libraries.',
    ],
  },
  {
    version: 'v3.4.0',
    releaseDate: 'October 2026',
    changeType: 'feature',
    title: 'Built-In On-Screen Touchscreen Keyboard for Raspberry Pi',
    isCurrent: false,
    highlights: [
      'Standard built-in virtual on-screen keyboard that automatically pops up when tapping any input or textarea',
      'Full touch layout with QWERTY letters, numbers row, Shift, Caps Lock, spacebar, and hold-to-repeat Backspace',
      'Dedicated symbols and special characters (?123 / #+=) with fast shortcuts for https://, .com, @, and URLs',
      'Real-time text preview toolbar with instant Clear button and Previous / Next field navigation arrows',
      'Tactile soft mechanical click sound synthesizer using Web Audio API (with quick mute toggle in toolbar)',
      'Floating manual keyboard summon button to open/hide the keyboard at any time on touch displays',
    ],
    details: [
      'Raspberry Pi Touchscreen Optimization: Chromium kiosk mode on Linux typically lacks a functional virtual keyboard when tapping text inputs. Lumina Home now includes an authentic, zero-dependency on-screen keyboard built right into the platform.',
      'Auto-Popup on Field Touch: Tapping into any text, password, URL, email, or notes field smoothly summons the keyboard docked at the bottom of the screen while auto-scrolling the active input so it is never obscured.',
      'Full QWERTY & Kiosk URL Keys: Includes standard numbers row, uppercase latching via Shift or double-tap Caps Lock, and dedicated symbol switches with direct shortcuts (.com, https://, /, @, -) making Wi-Fi passwords and calendar feed URLs quick and painless to enter.',
      'Form Navigation: The keyboard toolbar includes "Prev" and "Next" arrow buttons to jump across form fields without needing to reach for small touchscreen input boxes.',
      'Continuous Deletion & Field Clear: Backspace supports tap-and-hold for rapid backspacing, plus a dedicated "Clear" button in the status preview to empty any field with one tap.',
    ],
  },
  {
    version: 'v3.3.3',
    releaseDate: 'October 2026',
    changeType: 'fix',
    title: 'Tap to Enlarge QR Codes for Instant Guest Scanning',
    isCurrent: false,
    highlights: [
      'Interactive "Tap to Enlarge" badge and thumbnail overlay on all Party Screen QR cards',
      'High-contrast enlarged QR modal (up to 320px) easily scannable from across the room',
      'Simple, natural dismissal: tap the "Close" button, click anywhere outside the modal, or press ESC',
      'One-tap copy button for Wi-Fi passwords and direct browser launch for playlists/albums',
    ],
    details: [
      'Tap to Enlarge QR Cards: All three celebratory footer cards—Guest Wi-Fi, Party Playlist, and Guest Photo Drop—now feature clear, touch-friendly "Tap to Enlarge" buttons and responsive interactive thumbnails.',
      'Jumbo QR Scanning Overlay: Tapping opens an enlarged, high-contrast QR code rendered crisp via vector SVG up to 320px wide, allowing guests to scan effortlessly from across the living room or kitchen counter without crowding the display.',
      'Flexible Dismissal: The enlarged overlay can be instantly dismissed by tapping the prominent "Close" button, clicking anywhere on the darkened backdrop around the modal, or pressing the Escape key.',
      'Quick Copy & Direct Links: The enlarged modal displays clear network credentials with a one-tap copy button for guest Wi-Fi passwords and clickable browser links for playlist and photo drop URLs.',
    ],
  },
  {
    version: 'v3.3.2',
    releaseDate: 'October 2026',
    changeType: 'fix',
    title: 'Party Typography on Raspberry Pi, Text Alignment & Photo Dim/Blur Controls',
    isCurrent: false,
    highlights: [
      'Loaded cross-platform Fredoka & Nunito web fonts so Raspberry Pi kiosks render the exact bubbly rounded letters seen in preview',
      'Added 5 celebratory font styles: Playful Rounded, Bold Modern, Editorial Serif, Festive Script, and Retro Neon',
      'Added Text Position selector: Center Screen, Top of Screen (unobstructed faces), or Bottom Aligned',
      'Added interactive Photo Brightness / Dimming slider (10% to 100%) with quick presets',
      'Added interactive Background Photo Blur slider (0px to 25px) for sharp photos or dreamy ambient bokeh',
    ],
    details: [
      'Raspberry Pi Rounded Typography: Integrated Fredoka and Nunito web fonts from Google Fonts directly into the kiosk build. Because Linux and Chromium lack Apple system fonts, this guarantees that Raspberry Pi displays render the authentic soft bubble terminals seen in macOS previews.',
      'Font Style Palette: Hosts can choose between 5 distinct typography personalities: Playful Rounded (bubbly & joyful), Bold Modern (sleek sans-serif), Editorial Serif (classy & formal), Festive Script (celebration handwriting), and Retro Neon (arcade/synthwave).',
      'Vertical Alignment Control: You can position celebratory greetings at the top of the screen (leaving the central area completely unobstructed for family faces in photos), vertically centered as a classic centerpiece, or aligned towards the bottom above the QR cards.',
      'Photo Dimming & Brightness Slider: Fine-tune the brightness of background photos from 10% (moody dim) to 100% (raw vivid photos) with adaptive dark vignettes.',
      'Photo Blur & Soft Focus: Adjust photo blur from 0px (razor sharp for viewing memories) to 25px (soft ambient bokeh that spotlights the celebratory headline).',
    ],
  },
  {
    version: 'v3.3.1',
    releaseDate: 'October 2026',
    changeType: 'fix',
    title: 'Multi-Source Party Photos & Dedicated Event iCloud Albums',
    isCurrent: false,
    highlights: [
      'Option to connect a separate dedicated iCloud Shared Album specifically for this event or birthday',
      'Test Album Connection tool in settings with real-time photo count, album title, and thumbnail strip',
      'Curated celebration visual themes (Birthday Joy, Cocktail Lounge, Disco, Dinner, Tropical, Starry)',
      'Direct custom web image URLs input with automatic link parsing',
      'Interactive Guest Photo Drop QR code card allowing guests to upload photos from their phones live',
    ],
    details: [
      'Dedicated Event iCloud Albums: Hosts can now paste a dedicated public iCloud Shared Album link specifically created for a birthday, anniversary, or gathering, keeping the party slideshow focused on the guest of honor without altering the everyday family album.',
      'Live Album Verification: Settings includes a real-time "Test Album Connection" button verifying the album link, displaying the stream name, photo count, and thumbnail previews.',
      'Curated Party Themes: Added 6 high-definition ambient photography collections (Celebration & Birthday Joy, Cocktail Lounge, Disco Night, Dinner Gathering, Tropical Luau, Starry Ambient) providing instant festive visuals even when no custom album is available.',
      'Direct Web URLs: Support for pasting direct image URLs from cloud storage, personal photo servers, or web links.',
      'Guest Photo Drop QR Card: Optional on-screen QR card enabling guests to point their phones and drop their photos into the host’s shared album in real-time during the party.',
    ],
  },
  {
    version: 'v3.3.0',
    releaseDate: 'October 2026',
    changeType: 'feature',
    title: 'Party & Celebration Mode Screen',
    isCurrent: false,
    highlights: [
      'Dedicated celebration screen for parties, birthdays, anniversaries, and family gatherings',
      'Edge-to-edge photo slideshow with smart face-safe framing preventing heads from being cut off',
      'Ambient physics-based confetti or floating starlight sparkles (zero-overhead canvas engine)',
      'Customizable celebration banner with fast presets (Birthday, Cocktails, Dinner, Housewarming)',
      'Instant Guest Wi-Fi QR code card for seamless camera scan-to-connect',
      'Music & party playlist sharing card with direct scan link to Spotify, Apple Music, or Sonos',
      'Quick-access Party Mode triggers in the bottom dock, header bar, and Admin Settings',
    ],
    details: [
      'Dedicated Celebration Screen: One tap transforms the wall kiosk into an ambient celebration display featuring celebratory headlines, guest Wi-Fi QR access, and shared photo streams.',
      'Face-Safe Framing Inherited: Family photos automatically maintain face-safe upper-third framing so guests and loved ones remain clearly visible in every slideshow crossfade.',
      'Guest Wi-Fi Instant Scan: Guests can connect immediately to home Wi-Fi simply by aiming their smartphone camera at the crisp SVG QR code—no manual password typing needed.',
      'Party Playlist QR Code: Displays a live QR card linking directly to Spotify, Apple Music, or your DJ queue so guests can view what is playing or add songs to the party mix.',
      'Celebration Presets & Theme Colors: Six celebration themes (Gold, Neon Pink, Emerald, Cyan, Purple, Sunset Orange) and animated effects (Confetti, Sparkles, None) configurable in the new Party & Events settings tab.',
      'Frictionless Access: Switch into Party Mode instantly via the bottom dock or settings, and tap "Exit Party Mode" to seamlessly return to your dashboard.',
    ],
  },
  {
    version: 'v3.2.1',
    releaseDate: 'October 2026',
    changeType: 'fix',
    title: 'Automatic Chronological Sorting for Event Countdowns',
    isCurrent: false,
    highlights: [
      'Event Countdowns now automatically sort from closest to furthest away from today',
      'Eliminates arbitrary manual order so immediate birthdays and holidays appear at the top',
      'Events occurring Today are always pinned at the very top with celebratory badge',
      'Added "Sort Closest First" quick action button in Admin Settings',
    ],
    details: [
      'Automatic Chronological Ordering: Event countdowns on the wall display are now dynamically ordered from nearest to furthest away from today based on their next occurrence, regardless of the order they were entered into settings.',
      'Annual Event Intelligence: Accurately computes upcoming occurrences for annual recurring milestones, ensuring they slot into their proper chronological sequence before distant future events.',
      'Today Pinning: Events whose target day is today are given top priority with celebratory animated accents.',
      'Settings Quick Sort: Added a "Sort Closest First" button in the Admin Settings Countdown manager to synchronize the saved configuration order with the live display.',
    ],
  },
  {
    version: 'v3.2.0',
    releaseDate: 'October 2026',
    changeType: 'feature',
    title: 'Smart Face & Head Framing for iCloud Family Photos',
    isCurrent: false,
    highlights: [
      'Smart face & head focal bias (top 20%) preventing family faces from being cut off on widescreen displays',
      'Applied seamlessly across both the main Home wallpaper and StandBy screen saver',
      'Photo Framing & Face Focus controls in Admin Settings with 4 quick presets and fine-tuning slider',
      'Live interactive preview with dynamic focal anchor line and real-time safe-zone feedback',
      'Smooth 1000ms crossfade transitions between photos with 0ms latency and zero hardware thermal overhead',
    ],
    details: [
      'Smart Face & Head Anchoring: Eliminated symmetrical center-cropping on widescreen displays by introducing intelligent focal anchoring biased towards the upper 20% safe-band where heads and faces naturally reside in portrait and family group shots.',
      'Comprehensive Home & Screensaver Coverage: Both the active dashboard wallpaper and the ambient StandBy screen saver now automatically frame photos to keep family members completely visible.',
      'Admin Framing Controls: Added dedicated framing selectors to both Wallpaper and Screen Saver tabs in Admin Settings, offering Smart Face Bias (20%), Top Anchor (10%), Center Crop (50%), and a Custom Focal Offset slider.',
      'Live Safe-Zone Simulation: Live preview cards in Admin Settings render photos with your exact vertical focal offset and a dashed guide showing where the focal anchor sits.',
      'Zero Kiosk Thermal Overhead: Pure CSS background-position calculations avoid heavy client-side ML bundle sizes, ensuring silky smooth 60fps operation on low-power Raspberry Pi kiosks.',
    ],
  },
  {
    version: 'v3.1.0',
    releaseDate: 'October 2026',
    changeType: 'feature',
    title: 'Resilient Multi-iCal Sync & Enhanced Weather Legibility',
    isCurrent: false,
    highlights: [
      'Fault-tolerant iCloud & iCal sync with automatic retry backoff and rate-limit defense',
      'Persistent disk & memory caching (stale-while-revalidate) preventing blank schedule displays',
      'Staggered feed pacing to eliminate Apple CalDAV morning peak 503 throttling',
      'Enlarged high-contrast temperature and precipitation indicators on weather trend graphs',
      'Circadian Smart Briefing fused with both local touch events and cached external iCal feeds',
      'Weather modal React Hook ordering and JSON content-type negotiation safeguards',
    ],
    details: [
      'iCloud & CalDAV Fault Tolerance: Implemented automatic exponential backoff with jitter and Retry-After header compliance for Apple CalDAV edge clusters, defending against high-volume morning 503 rate limits.',
      'Persistent Stale-While-Revalidate Caching: Added persistent storage (~/.luminahome/calendar_cache.json) and memory caching so wall displays seamlessly retain and serve family schedules even during upstream cloud outages.',
      'Staggered Multi-Feed Pacing: Automatically staggers requests across multiple calendar feeds with polite 350-500ms pacing, preventing burst firewall flags on Apple servers.',
      'Weather Graph Legibility: Redesigned the temperature and precipitation complication indicators on the right side of the 24-hour weather trend graphs with enlarged typography and high-contrast pill styling for effortless readability from across the room.',
      'Briefing Schedule Fusion: Unified the daily smart circadian briefing engine to aggregate both direct kiosk touch events and cached external iCal subscriptions for accurate morning and evening summaries.',
      'Engine Stability: Resolved React Hook rendering order in weather details modals and hardened backend API proxy routing.',
    ],
  },
  {
    version: 'v3.0.0',
    releaseDate: 'October 2026',
    changeType: 'major',
    title: 'Daily Smart Briefings & Interactive Two-Way Kiosk',
    highlights: [
      'Daily morning and evening smart summary briefings synthesized from weather, schedule, reminders, and countdowns',
      'Web Speech API audio voice narration with real-time waveform visualizer',
      'Direct two-way calendar event creation and editing right on the wall touch screen',
      'Interactive household checklist tasks with tap-to-complete check-off',
      'Touch-friendly 48px+ targets and quick event category presets (School Run, Dinner, Doctor, Chores)',
      'Gemini AI-powered circadian synthesis with offline local template engine',
    ],
    details: [
      'Daily Circadian Briefings: Proactively greets the household with contextual morning and evening summaries. Morning mode highlights high temperatures, rain alerts, and the first event of the day; evening mode provides tomorrow preparation and milestone countdowns.',
      'Voice Read-Aloud Narration: Tap the "Listen" button on any wall screen to hear the day\'s briefing read aloud with friendly natural speech synthesis and an animated audio waveform indicator.',
      'Direct Two-Way Event Creation: Create, modify, and delete calendar events directly from the kiosk display without needing a smartphone or computer. Tap any day on the month grid or the header "+" button to open the touch-friendly event sheet.',
      'Interactive Household Reminders: Tap any checklist item directly on the dashboard to toggle task completion with instant server synchronization. Add new reminders with the quick-entry bar.',
      'Gemini AI & Offline Synthesizer: Powered by Google GenAI (gemini-3.8-flash) for warm, natural phrasing, with an ultra-reliable local template engine when offline.',
    ],
  },
  {
    version: 'v2.9.2',
    releaseDate: 'October 2026',
    changeType: 'fix',
    title: 'Kiosk Navigation Streamline & System Tray Refresh',
    highlights: [
      'Removed redundant floating Admin Settings, Full Screen, and Refresh buttons from top right',
      'Added dedicated Refresh button down next to live clock in bottom system tray area',
      'Completely unobstructed display view preventing widget overlap',
    ],
    details: [
      'Streamlined Controls: Eliminated redundant floating top-right buttons, preventing overlap with weather complications and location banners.',
      'System Tray Refresh: Added a responsive refresh button next to the bottom live clock that syncs dashboard config and calendar feeds on demand with smooth spin feedback.',
    ],
  },
  {
    version: 'v2.9.1',
    releaseDate: 'October 2026',
    changeType: 'fix',
    title: 'Streamlined Event Countdowns & Expanded Agenda Schedule',
    highlights: [
      'Event Countdowns by default show clean number-of-days counter',
      'Agenda Schedule expands into freed space with fixed calendar size',
      'Calendar feed badges/legend hidden by default in header for distraction-free view',
      'Configurable countdown display format toggle in Admin Dashboard (Days vs Full)',
    ],
    details: [
      'Days-Only Default: Countdown cards now feature a compact, high-contrast days-to-go pill counter by default, removing cluttered hours, minutes, and seconds while preserving annual rollover and celebratory completion banners.',
      'Expanded Agenda Grid: Freed horizontal space is redirected into the Agenda Schedule list, allowing event titles and time ranges to render with exceptional clarity.',
      'Fixed Month Calendar Width: The mini-month calendar grid maintains its ideal fixed compact width, ensuring no disproportionate stretching occurs.',
      'Distraction-Free Header: Removed static feed category tags from the Schedule & Events widget header by default, with an optional toggle in Calendar settings.',
    ],
  },
  {
    version: 'v2.9.0',
    releaseDate: 'October 2026',
    changeType: 'feature',
    title: 'Apple Photos iCloud Shared Stream & Centralized Release Sync',
    highlights: [
      'Apple Photos iCloud Shared Album background & screensaver live stream',
      'Real-time Apple webstream/webasseturls handshake & high-res image proxy',
      'Configurable photo cycle timer (1–60 mins) with custom backdrop brightness & blur',
      'Unified single-source-of-truth versioning and synchronized changelog system',
      'Admin album tester, thumbnail gallery preview, and instant background sync',
    ],
    details: [
      'iCloud Shared Album Stream: Connect any public Apple Photos iCloud Shared Album URL to turn your smart kiosk into an ambient digital photo frame. Works across both wallpaper background and screensaver modes.',
      'Server-Side Handshake & Proxy: Automatically decodes Apple base62 token redirects, discovers the closest cluster base URL, queries webasseturls for the highest-resolution derivative, and proxies image assets securely with in-memory caching.',
      'Legibility Backdrop Controls: Fine-tune photo brightness (10% to 100%) and gaussian blur (0px to 20px) independently for wallpaper and screensaver, keeping clocks and calendar widgets razor sharp.',
      'Centralized Release Sync: Single source of truth for version number and changelog history across package.json, server hardware telemetry, admin navigation badges, and system update states.',
      'Interactive Album Inspector: Validate iCloud shared album URLs directly within the Admin Dashboard with instant photo count readout and responsive thumbnail preview grid.',
    ],
  },
  {
    version: 'v2.8.0',
    releaseDate: 'October 2026',
    changeType: 'feature',
    title: 'Calendar Month Grid & High-Contrast Visual Indicators',
    highlights: [
      'High-contrast day-cell active date rings & today emphasis',
      'Multi-feed event indicators and colored dot complication tags',
      'Expanded responsive month view grid navigation and agenda sync',
      'Micro-animations for calendar month transitions and quick-jump picker',
    ],
    details: [
      'Visual Day Markers: Distinct high-contrast rings and background fills for current day, active events, and multi-day spans across Month, Agenda, and Year views.',
      'Multi-Feed Legend: Clearly identify event sources with configurable color tags and category markers across family calendars.',
      'Rapid Navigation: Seamlessly navigate between months and jump back to Today with one tap from any screen mode.',
    ],
  },
  {
    version: 'v2.7.0',
    releaseDate: 'October 2026',
    changeType: 'feature',
    title: 'Multi-Item Countdown Widget & Milestone Celebrations',
    highlights: [
      'Multiple concurrent scrollable event countdowns in a single widget',
      'Automatic celebratory completion message upon reaching milestone date/time',
      'Custom icon selector and color accents per countdown item',
      'High-visibility pill timers with days, hours, and minutes breakdown',
    ],
    details: [
      'Multi-Countdown Grid: Track birthdays, vacations, holidays, and family milestones concurrently in an elegant scrollable agenda container.',
      'Milestone Completion Banner: When the target time is reached, the widget dynamically displays your personalized celebration banner (e.g. "🎉 Happy Birthday!", "🌴 Vacation Time!").',
      'Custom Iconography & Accents: Assign dedicated Lucide icons and vibrant color accents to distinct countdown cards.',
      'Compact & Dense Options: Smooth scrollbar styling and touch-friendly controls optimized for wall-mounted kiosks.',
    ],
  },
  {
    version: 'v2.6.0',
    releaseDate: 'October 2026',
    changeType: 'feature',
    title: 'Core Kiosk Streamline & Liquid Glass Ambient Screen Saver',
    highlights: [
      'Ultra-Dim Red Night Mode for screensaver with on-screen & scheduled toggle',
      'Anti-burn-in micro-drift pixel shift for all-night displays',
      'Apple Liquid Glass screensaver with pulsing seconds colon',
      'Weather single-degree symbol fix & dynamic location auto-detect',
      'Git update engine & remote fetch fix',
    ],
    details: [
      'Night Mode StandBy: Ultra-dim pure crimson red monochrome night clock on pitch black background to eliminate blue light, preserve night vision, and prevent sleep disruption in bedrooms.',
      'Circadian Schedule & Quick Toggle: Includes an unobtrusive on-screen Moon toggle button and optional time-based schedule (e.g. 10 PM to 7 AM) with customizable dimming (50% to 95%).',
      'Anti-Burn-In Micro-Drift: Automatic 2-4px pixel shifting every 3 minutes prevents OLED burn-in and LCD image retention during overnight displays.',
      'Core Streamline: Streamlined UI down to essential kiosk features (Calendar, Weather, Clock, Notes, Countdown, News, and Hardware Telemetry) for maximum speed and rock-solid stability.',
      'Liquid Glass Screen Saver: Minimalist full-screen Apple liquid glass digital clock with rhythmic seconds-pulsing colon and compact date/weather complication.',
      'Weather Accuracy: Resolved duplicate degree symbol formatting glitch, ensuring consistent single-degree readout.',
    ],
  },
  {
    version: 'v2.5.0',
    releaseDate: 'October 2026',
    changeType: 'feature',
    title: 'Lumina Home Core Streamline & System Health Monitor',
    highlights: [
      'Core display streamline & performance optimization',
      'Hardware & device telemetry dashboard',
      'Smart weather caching & 503 fault tolerance',
      'Automated divergent-branch updater',
    ],
    details: [
      'Streamlined Core: Focused on essential wall kiosk functions — clock, high-contrast weather, multi-feed calendar, notes, event countdowns, and news ticker.',
      'New System Menu: Added real-time CPU load, CPU temperature thermal monitoring, RAM utilization, root storage breakdown, and system uptime.',
      'One-Click Update Engine: Modernized with automated Git stash, fetch, and hard-reset sync, preventing divergent branch pull locks.',
      'Weather Resilience: In-memory stale-while-revalidate caching and custom user-agent headers to prevent Open-Meteo 503 and rate limit disruptions.',
      'Service Management: Added one-click service restart and Raspberry Pi host reboot triggers directly from the web interface.',
    ],
  },
  {
    version: 'v2.4.0',
    releaseDate: 'October 2026',
    changeType: 'feature',
    title: 'Apple HomeView Ambient StandBy & Typography',
    highlights: [
      'Ambient StandBy dual-panel screensaver',
      'Curated 4K wallpaper presets & Unsplash rotation',
      'Automated red night mode and touch wake',
    ],
    details: [
      'Ambient StandBy Mode: Apple-style dual widget clocks, weather dials, and photo complications with night-mode red tint.',
      'Touch Wake: Instant responsiveness when touching anywhere on screen to return to the active kiosk display.',
      'Dynamic Wallpapers: Ultra-wide landscape presets with custom dimming and blur controls for optimal text legibility.',
    ],
  },
  {
    version: 'v2.3.0',
    releaseDate: 'October 2026',
    changeType: 'feature',
    title: 'Drag-and-Drop Visual Grid & Multi-Feed Calendar',
    highlights: [
      'Interactive 12-column widget grid layout',
      'Multi-feed iCal / ICS calendar aggregator',
      'Live news ticker & sticky family reminders',
    ],
    details: [
      'Visual Grid Customizer: Resize and position clock, weather, calendar, countdown, and news widgets freely.',
      'Multi-Feed Calendar: Aggregate family iCloud, Google, Outlook, and webcal feeds with recurring event expansion.',
      'Notes & Reminders: Inspirational daily quotes and interactive household reminders widget.',
    ],
  },
];

export function inferReleaseChangeType(version: string, explicit?: ReleaseChangeType): ReleaseChangeType {
  if (explicit) return explicit;
  const cleaned = version.replace(/^v/i, '');
  const parts = cleaned.split('.').map((n) => parseInt(n, 10));
  if (parts.length >= 3) {
    const [, minor, patch] = parts;
    if (patch > 0) return 'fix';
    if (minor === 0) return 'major';
    return 'feature';
  }
  return 'feature';
}

export function getCurrentRelease(): ReleaseNote {
  return RELEASE_NOTES[0];
}

export function getAppVersion(): string {
  return APP_VERSION;
}
