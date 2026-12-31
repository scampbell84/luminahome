export interface CalendarFeed {
  id: string;
  name: string;
  url: string;
  color: string;
  enabled: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  start: string; // ISO string
  end: string;   // ISO string
  allDay: boolean;
  location?: string;
  description?: string;
  calendarId: string;
  calendarName: string;
  color: string;
  isLocal?: boolean;
}

export interface WeatherAlert {
  id: string;
  event: string;
  headline: string;
  severity: 'advisory' | 'watch' | 'warning' | 'extreme';
  description?: string;
  instruction?: string;
  source?: string;
  effective?: string;
  expires?: string;
  color?: 'amber' | 'red' | 'yellow' | 'orange';
}

export type WeatherModel =
  | 'auto'
  | 'ukmo_seamless'
  | 'ecmwf_ifs025'
  | 'best_match'
  | 'icon_seamless'
  | 'gfs_seamless';

export interface HourlyPoint {
  time: string; // ISO string e.g. "2026-10-22T14:00"
  hour: number; // 0 to 23
  hourLabel: string; // "14:00" or "2 PM"
  temp: number;
  apparentTemp: number;
  precipitationProb: number; // 0 to 100%
  precipitationAmount: number; // in mm or in
  weatherCode: number;
  condition: string;
  icon: string;
  isDay: boolean;
  windSpeed?: number;
  windGusts?: number;
  windDirection?: number; // degrees 0-360
  humidity?: number; // 0-100%
  dewPoint?: number;
  uvIndex?: number;
  pressure?: number; // hPa
  visibility?: number; // km or mi
  cloudCover?: number; // 0-100%
}

export interface DetailedDailyForecast {
  date: string;
  dayName: string;
  shortDay: string;
  dayInitial: string;
  dayNum: number;
  minTemp: number;
  maxTemp: number;
  weatherCode: number;
  icon: string;
  condition: string;
  precipitationProb: number;
  precipitationAmount?: number;
  yesterdayMinTemp?: number;
  yesterdayMaxTemp?: number;
  summaryText?: string;
  hourly?: HourlyPoint[];
  sunrise?: string;
  sunset?: string;
  daylightDurationSeconds?: number;
  uvIndexMax?: number;
  windSpeedMax?: number;
  windGustsMax?: number;
  windDirectionDominant?: number;
  humidityMean?: number;
  pressureMean?: number;
  visibilityMean?: number;
}

export interface AirQualityData {
  europeanAqi: number;
  usAqi: number;
  pm2_5: number;
  pm10: number;
  ozone?: number;
  nitrogenDioxide?: number;
  category: 'Good' | 'Fair' | 'Moderate' | 'Poor' | 'Very Poor' | 'Hazardous';
  advice: string;
}

export interface WeatherRadarFrame {
  time: number; // Unix seconds
  path: string;
  isNowcast: boolean;
}

export interface WeatherRadarData {
  host: string;
  generated: number;
  frames: WeatherRadarFrame[];
}

export interface WindFieldPoint {
  lat: number;
  lon: number;
  speed: number;
  direction: number; // Meteorological degrees (coming from)
  u: number; // Eastward vector component
  v: number; // Northward vector component
}

export interface WeatherWindFieldData {
  centerLat: number;
  centerLon: number;
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
  rows: number;
  cols: number;
  unit: string;
  points: WindFieldPoint[];
  lastUpdated: string;
}

export interface WeatherData {
  city: string;
  latitude?: number;
  longitude?: number;
  isDay?: boolean;
  temp: number;
  apparentTemp: number;
  condition: string;
  weatherCode: number;
  icon: string;
  humidity: number;
  dewPoint?: number;
  windSpeed: number;
  windGusts?: number;
  windDirection?: number;
  windUnit: string;
  tempUnit: string;
  precipUnit?: 'mm' | 'in';
  visibility?: number;
  visibilityUnit?: 'km' | 'mi';
  pressure?: number;
  pressureTrend?: 'rising' | 'steady' | 'falling';
  cloudCover?: number;
  uvIndex?: number;
  sunrise?: string;
  sunset?: string;
  daylightDurationSeconds?: number;
  precipitationProb?: number;
  past24hPrecipitation?: number;
  next24hPrecipitation?: number;
  airQuality?: AirQualityData | null;
  hourlyUpcoming?: HourlyPoint[];
  alerts?: WeatherAlert[];
  activeAlert?: WeatherAlert | null;
  daily: DetailedDailyForecast[];
  modelSource?: string;
  lastUpdated: string;
}

export interface NewsItem {
  id: string;
  title: string;
  link?: string;
  pubDate?: string;
  source?: string;
  snippet?: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export type WidgetZone = 
  | 'top-left' 
  | 'top-right' 
  | 'center-left' 
  | 'center-right' 
  | 'bottom-left' 
  | 'bottom-right' 
  | 'bottom-bar'
  | 'sidebar';

export type CalendarTheme = 'default' | 'minimal' | 'glass' | 'vibrant' | 'monochrome' | 'warm' | 'nordic' | 'forest';
export type CalendarStartOfWeek = 'monday' | 'sunday';

export interface CalendarHolidayToggles {
  us?: boolean;
  uk?: boolean;
  scotland?: boolean;
  canada?: boolean;
  australia?: boolean;
  germany?: boolean;
  france?: boolean;
  ireland?: boolean;
  spain?: boolean;
  italy?: boolean;
  netherlands?: boolean;
  newzealand?: boolean;
}

export interface CountdownItem {
  id: string;
  title: string;
  targetDate: string; // ISO date format or YYYY-MM-DD / YYYY-MM-DDTHH:mm
  icon: string;
  annual?: boolean; // Toggles 'Annual' recurring events (birthdays, anniversaries)
}

export interface ICloudPhoto {
  id: string;
  url: string; // High-res JPEG poster frame (guaranteed image snapshot)
  thumbnailUrl?: string;
  videoUrl?: string; // Streaming video stream URL if item is a video
  mediaType?: 'photo' | 'video';
  duration?: number;
  width: number;
  height: number;
  caption?: string;
  dateCreated?: string;
}

export type WallpaperCategoryId =
  | 'mountains'
  | 'forests'
  | 'oceans'
  | 'night'
  | 'deserts'
  | 'architecture'
  | 'abstract'
  | 'atmosphere';

export type PresetShuffleMode = 'single' | 'shuffle_category' | 'shuffle_all';

export type SolarPhase = 'dawn' | 'day' | 'golden' | 'dusk' | 'night';

export type WeatherMood =
  | 'clear'
  | 'partly_cloudy'
  | 'cloudy'
  | 'fog'
  | 'rain'
  | 'storm'
  | 'snow';

export interface WallpaperCategory {
  id: WallpaperCategoryId;
  name: string;
  description: string;
}

export interface WallpaperPreset {
  id: string;
  name: string;
  location?: string;
  category: string;
  categoryId: WallpaperCategoryId;
  url: string;
  thumbnail: string;
  fallbackGradient: string;
  solarPhases?: SolarPhase[];
  weatherMoods?: WeatherMood[];
}

export interface AppConfig {
  general: {
    orientation: 'landscape' | 'portrait';
    theme: 'dark' | 'midnight' | 'slate' | 'oled-black' | 'woodland';
    backgroundType: 'preset' | 'weather_time' | 'unsplash' | 'custom_url' | 'solid' | 'icloud_album';
    presetWallpaper: string;
    presetMode?: PresetShuffleMode; // 'single' | 'shuffle_category' | 'shuffle_all'
    presetCategory?: WallpaperCategoryId; // Category shuffled when presetMode === 'shuffle_category'
    unsplashKeyword: string;
    customBackgroundUrl: string;
    backgroundDim: number; // 0.0 to 0.9
    backgroundBlur: number; // 0 to 10
    rotateBackgroundInterval: number; // minutes: 60 (1h), 720 (12h), 1440 (daily)
    icloudAlbumUrl?: string; // Apple Photos iCloud Shared Album URL
    icloudCycleMinutes?: number; // 1, 3, 5, 10, 15, 30, etc.
    icloudBrightness?: number; // 10 to 100 percent
    icloudBlur?: number; // 0 to 25 px
    photoFocalBias?: 'face_bias' | 'top' | 'center' | 'custom'; // Smart framing focus point
    photoFocalOffsetY?: number; // 0 to 100 percentage (default: 20 for face bias)
    icloudShuffle?: boolean; // Random non-repeating shuffle (default: true) vs sequential
    kioskHideCursor: boolean;
    heartbeatIntervalSeconds: number;
    fontSizeScale: 'sm' | 'md' | 'lg' | 'xl';
  };
  layout: {
    widgetZones: {
      clock: WidgetZone;
      weather: WidgetZone;
      calendar: WidgetZone;
      news: WidgetZone;
      countdown: WidgetZone;
      notes: WidgetZone;
      system: WidgetZone;
      rewards?: WidgetZone;
      meals?: WidgetZone;
    };
    gridColumns: number; // 12 columns by default
    gridItems?: Array<{
      i: string;
      x: number;
      y: number;
      w: number;
      h: number;
      minW?: number;
      minH?: number;
    }>;
  };
  clock: {
    enabled: boolean;
    style: 'digital' | 'analog' | 'minimal';
    format24: boolean;
    showSeconds: boolean;
    showDate: boolean;
    timezone: string;
  };
  weather: {
    enabled: boolean;
    cityName: string;
    latitude: number;
    longitude: number;
    units: 'imperial' | 'metric';
    model?: WeatherModel;
    show5Day: boolean;
    refreshIntervalMinutes: number;
    showAlertBadge?: boolean;
    testAlert?: boolean;
  };
  calendar: {
    enabled: boolean;
    view: 'split' | 'agenda' | 'month';
    theme?: CalendarTheme;
    startOfWeek?: CalendarStartOfWeek;
    holidays?: CalendarHolidayToggles;
    maxAgendaDays: number;
    maxAgendaItems: number;
    showPastEventsToday: boolean;
    feeds: CalendarFeed[];
    refreshIntervalMinutes: number;
    showLegend?: boolean; // Toggles feed badges/type legend in widget header (default: false / off)
    allowTouchCreation?: boolean; // Allows adding events directly via touch screen (default: true)
  };
  news: {
    enabled: boolean;
    feedUrl: string;
    feedName: string;
    displayMode: 'ticker' | 'card';
    maxItems: number;
    cycleSeconds: number;
    refreshIntervalMinutes: number;
  };
  countdown: {
    enabled: boolean;
    title?: string;
    targetDate?: string;
    icon?: string;
    annual?: boolean;
    items?: CountdownItem[];
    displayMode?: 'days' | 'full'; // 'days' = shows only number of days until event (default), 'full' = days, hours, mins, secs
  };
  notes: {
    enabled: boolean;
    mode: 'quote' | 'custom_note' | 'checklist';
    customNote: string;
    checklist: ChecklistItem[];
    quoteCategory: 'inspirational' | 'stoic' | 'wisdom' | 'tech';
  };
  briefing: {
    enabled: boolean;
    morningStartHour?: number; // e.g. 5 (5:00 AM)
    eveningStartHour?: number; // e.g. 17 (5:00 PM)
    showInHeader: boolean;
    enableVoicePlayback: boolean;
    useAiSynthesis: boolean;
    autoPopup?: boolean; // Auto-display briefing overlay at scheduled times (default: true)
    morningTime?: string; // e.g. "07:00" (default: 7:00 AM)
    afternoonTime?: string; // e.g. "12:00" (default: 12:00 PM)
    eveningTime?: string; // e.g. "16:30" (default: 4:30 PM)
  };
  system: {
    enabled: boolean;
    showIp: boolean;
    showUptime: boolean;
    virtualKeyboard?: boolean; // On-Screen Virtual Keyboard for Raspberry Pi touchscreen (default: true)
    virtualKeyboardSound?: boolean; // Key click audio feedback (default: true)
  };
  screensaver: {
    enabled: boolean;
    idleTimeoutMinutes: number; // Idle time in minutes before screensaver turns on (e.g. 1, 2, 3, 5, 10, 15, 30; 0 = disabled)
    style: 'standby-duo' | 'weather-focus' | 'photo-art' | 'bold-digital' | 'classic-analog' | 'cosmic-glow' | 'night-stand';
    artworkCategory: 'all' | 'nature' | 'architecture' | 'space' | 'abstract';
    clockColor: 'sunset' | 'glacier' | 'emerald' | 'white' | 'crimson' | 'lavender';
    showWeatherComplication: boolean;
    showCalendarComplication: boolean;
    showBinReminder: boolean;
    autoNightMode: boolean; // Auto-switches to red monochrome night mode after 10 PM
    artCycleSeconds: number; // Frequency to rotate artwork photos
    dimLevel: number; // 0 to 60 percent screen dimming for ambient comfort
    nightMode?: boolean; // Manual toggle: forces ultra-dim red monochrome night mode
    nightModeDimLevel?: number; // 50 to 95 percent ultra-dim brightness level for night mode (default: 80)
    nightModeScheduleEnabled?: boolean; // Enable automatic time-based night mode schedule
    nightModeStartTime?: string; // Time of day to activate night mode (HH:mm, e.g. "22:00")
    nightModeEndTime?: string; // Time of day to deactivate night mode (HH:mm, e.g. "07:00")
    nightModePixelShift?: boolean; // Subtle anti-burn-in micro-drift for OLED/LCD screens
    weatherWidgetView?: 'current' | 'humidity' | 'forecast'; // Default view for HomeView Weather Widget
    showWeatherWidget?: boolean; // Enable/disable dedicated weather widget in screensaver
    backgroundType?: 'liquid-glow' | 'icloud_album' | 'solid'; // Background style for screensaver
    icloudAlbumUrl?: string; // Dedicated screensaver album URL (falls back to general.icloudAlbumUrl)
    icloudCycleMinutes?: number; // 1, 3, 5, 10, 15, 30 min
    photoBrightness?: number; // 10 to 100 percent (default 40%)
    photoBlur?: number; // 0 to 25 px (default 4px)
    photoFocalBias?: 'face_bias' | 'top' | 'center' | 'custom'; // Smart framing focus point
    photoFocalOffsetY?: number; // 0 to 100 percentage (default: 20 for face bias)
    icloudShuffle?: boolean; // Random non-repeating shuffle (default: true) vs sequential
  };
  navigation?: NavigationConfig;
  kitchen?: KitchenConfig;
  ambientDimming?: AmbientDimmingConfig; // Smart Day/Evening/Night ambient auto-dimming schedule
  party?: PartyConfig;
  rewards?: RewardConfig;
  advent?: AdventConfig;
  homeAssistant?: HomeAssistantConfig;
}

export interface NavigationConfig {
  showCalendar: boolean;       // Default: true (only extra screen enabled on new install)
  showWeather?: boolean;       // Default: false
  showKitchen?: boolean;       // Default: false
  showRewards: boolean;        // Default: false
  showAdvent: boolean;         // Default: false
  showHomeAssistant: boolean;  // Default: false
  showMusicAssistant: boolean; // Default: false
  showParty: boolean;          // Default: false
  showScreensaver: boolean;    // Default: false
}

export type MealDayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface DayMealPlan {
  breakfast: string;
  lunch: string;
  dinner: string;
  notes?: string;
}

export type GroceryAisle =
  | 'produce'
  | 'dairy'
  | 'bakery'
  | 'pantry'
  | 'meat'
  | 'frozen'
  | 'household';

export interface GroceryItem {
  id: string;
  name: string;
  quantity?: string;
  aisle: GroceryAisle;
  checked: boolean;
  addedAt: string;
}

export interface KitchenTimer {
  id: string;
  label: string;
  durationSeconds: number;
  remainingSeconds: number;
  status: 'idle' | 'running' | 'paused' | 'done';
  endAt?: number; // Epoch ms when timer completes (while running)
  createdAt: string;
}

export interface KitchenConfig {
  showWidget?: boolean; // Toggles Tonight's Dinner widget on Home display screen (default: true)
  meals: Record<MealDayKey, DayMealPlan>;
  groceries: GroceryItem[];
  timers: KitchenTimer[];
  enableTimerSound?: boolean;
}

export interface HomeAssistantShortcut {
  id: string;
  label: string;
  path: string; // Relative dashboard path e.g. "/lovelace/0", "/energy", "/dashboard-lights"
}

export interface AmbientDimmingConfig {
  enabled: boolean; // Auto-adjust wall brightness across Day / Evening / Night
  dayStartTime: string; // HH:mm e.g. "07:00"
  dayDim: number; // 0 to 80% dimming overlay
  eveningStartTime: string; // HH:mm e.g. "18:30"
  eveningDim: number; // 0 to 80% dimming overlay
  nightStartTime: string; // HH:mm e.g. "22:00"
  nightDim: number; // 0 to 85% dimming overlay
  manualOverrideDim?: number | null; // null = follow schedule, number = temporary manual dim %
}

export interface HomeAssistantConfig {
  enabled: boolean; // Controls Home Assistant tab visibility in BottomMenuBar (default: false)
  url: string; // Base Home Assistant URL (default: "http://homeassistant.local:8123")
  musicAssistantEnabled?: boolean; // Controls Music Assistant tab visibility in BottomMenuBar (default: false)
  musicAssistantUrl?: string; // Direct Music Assistant URL (default: "http://homeassistant.local:8095")
  musicAssistantToken?: string; // Optional Music Assistant long-lived API token (server-side use only)
  showNowPlayingBar?: boolean; // Show subtle floating Now Playing bar on Home screen while playing (default: true)
  shortcuts?: HomeAssistantShortcut[]; // Legacy optional dashboard shortcuts
}

export interface AdventConfig {
  enabled: boolean; // Manual Settings toggle controlling BottomMenuBar visibility (default: false)
  doorOrder: 'shuffled' | 'sequential';
  enableAnimations: boolean;
  enableSoundEffects: boolean;
  parentPreviewMode: boolean; // Allows parents to unlock/preview any door for testing
  openedYear: number;
  openedDoors: number[]; // Door numbers 1..24 already opened this year
}

export interface ChildProfile {
  id: string;
  name: string;
  avatarIcon: string; // e.g. 'star' | 'heart' | 'rocket' | 'crown' | 'smile' | 'sparkles'
  avatarColor: string; // e.g. 'amber' | 'sky' | 'rose' | 'emerald' | 'purple' | 'orange'
  currentStars: number;
  lifetimeStars: number;
}

export interface RewardTask {
  id: string;
  title: string;
  icon?: string;
  description?: string;
  category: 'routine' | 'chore' | 'learning' | 'behaviour' | 'health';
  points: number; // default: 1
  frequency?: 'daily' | 'weekly'; // default: 'daily' (Mon-Sun) vs 'weekly' (complete anytime this week)
  targetPerWeek?: number; // default: 1 for weekly tasks
  assignedChildIds?: string[]; // IDs of children this task applies to (empty = all)
}

export interface StarLogEntry {
  id: string; // `${childId}_${taskId}_${dateStr}`
  childId: string;
  taskId: string;
  date: string; // YYYY-MM-DD
  starsAwarded: number;
  timestamp: number;
  approvedBy?: string; // e.g. "Mom", "Dad", "Parent"
}

export interface RewardShopItem {
  id: string;
  title: string;
  cost: number;
  icon?: string;
  description?: string;
  category?: 'treat' | 'activity' | 'privilege' | 'toy';
  enabled: boolean;
}

export interface RewardRedemption {
  id: string;
  childId: string;
  rewardId: string;
  rewardTitle: string;
  starCost: number;
  date: string; // ISO string
  status: 'approved' | 'completed';
  approvedBy?: string; // e.g. "Mom", "Dad", "Parent"
}

export interface RewardAuditEvent {
  id: string;
  type: 'star_earned' | 'star_removed' | 'redemption' | 'manual_adjustment';
  timestamp: string; // ISO string e.g. "2026-10-27T13:40:00.000Z"
  childId: string;
  childName: string;
  childAvatar?: string;
  actionTitle: string; // Task title or Reward Shop item title
  starsDelta: number; // e.g. +1, +2, -15, -1
  category?: string; // chore, treat, routine, etc.
  approvedBy: string; // e.g. "Mom", "Dad", "Parent (PIN Verified)"
  notes?: string;
}

export interface RewardConfig {
  enabled: boolean;
  showWidget?: boolean; // Toggles Star Bank widget on Home display screen (default: true)
  parentPin: string; // default e.g. "1234"
  requirePinForRedemption: boolean; // default: true
  requirePinForStarRemoval: boolean; // default: true
  enableSoundEffects: boolean; // default: true
  enableConfetti: boolean; // default: true
  parentNames?: string[]; // e.g. ["Mom", "Dad"]
  activeParent?: string; // e.g. "Mom"
  children: ChildProfile[];
  tasks: RewardTask[];
  shopItems: RewardShopItem[];
  starLogs: StarLogEntry[];
  redemptions: RewardRedemption[];
  auditLogs?: RewardAuditEvent[];
}

export type PartyAccentColor = 'gold' | 'neon-pink' | 'emerald' | 'cyan' | 'purple' | 'amber';
export type PartyEffect = 'confetti' | 'sparkles' | 'none';

export type PartyPhotoSourceType =
  | 'dedicated_icloud'
  | 'wallpaper_sync'
  | 'curated_theme'
  | 'custom_urls'
  | 'sample'
  | 'icloud_album';

export type PartyCuratedTheme =
  | 'celebration'
  | 'cocktails'
  | 'disco'
  | 'dinner'
  | 'tropical'
  | 'starry';

export type PartyFont = 'rounded' | 'modern' | 'serif' | 'script' | 'neon';
export type PartyTextAlignment = 'center' | 'top' | 'bottom';

export interface PartyConfig {
  enabled: boolean;
  active: boolean; // Whether party screen is currently launched
  title: string; // e.g. "Happy 30th Birthday, Sarah!"
  subtitle?: string; // e.g. "Eat, drink, dance & celebrate with us!"
  accentColor: PartyAccentColor;
  effects: PartyEffect;
  font?: PartyFont; // Font family style (default 'rounded' for bubbly letters)
  textAlignment?: PartyTextAlignment; // 'center' | 'top' | 'bottom'
  photos: {
    sourceType: PartyPhotoSourceType;
    icloudAlbumUrl?: string; // Dedicated event photo album or syncs with main album
    curatedTheme?: PartyCuratedTheme;
    customUrls?: string[];
    cycleSeconds: number; // 5 to 60 seconds
    photoBrightness?: number; // 20% to 100%
    photoBlur?: number; // 0 to 20 px
    photoFocalOffsetY?: number; // Face-bias framing offset (default 20%)
    shuffle?: boolean; // Random non-repeating shuffle (default: true)
    playbackOrder?: 'shuffle' | 'sequential'; // 'shuffle' | 'sequential' (default: 'shuffle')
    guestUploadEnabled?: boolean;
    guestUploadUrl?: string;
    guestUploadTitle?: string;
  };
  wifi: {
    enabled: boolean;
    networkName: string;
    password: string;
    securityType?: 'WPA' | 'WEP' | 'nopass';
  };
  music: {
    enabled: boolean;
    title: string; // e.g. "Tonight's House Party Mix"
    playlistUrl?: string; // Spotify / Apple Music / YouTube Music URL
    djNote?: string; // e.g. "Scan to open playlist & queue songs"
  };
}

export type ScreenSaverStyle = 'standby-duo' | 'weather-focus' | 'photo-art' | 'bold-digital' | 'classic-analog' | 'cosmic-glow' | 'night-stand';
export type ScreenSaverArtworkCategory = 'all' | 'nature' | 'architecture' | 'space' | 'abstract';
export type ScreenSaverClockColor = 'sunset' | 'glacier' | 'emerald' | 'white' | 'crimson' | 'lavender';
export type ScreensaverWeatherWidgetView = 'current' | 'humidity' | 'forecast';


export interface SystemInfo {
  hostname: string;
  platform: string;
  uptimeSeconds: number;
  nodeVersion: string;
  appVersion?: string;
  memoryMb: {
    free: number;
    total: number;
    used: number;
    usedPercentage?: number;
  };
  cpu?: {
    model: string;
    cores: number;
    loadAverage: number[];
    temperatureCelsius?: number | null;
  };
  disk?: {
    totalGb: number;
    freeGb: number;
    usedGb: number;
    usedPercentage: number;
  } | null;
  networkInterfaces: Array<{
    name: string;
    address: string;
    family: string;
  }>;
  displayUrl: string;
  adminUrl: string;
  serverTime: string;
  repoUrl?: string;
  repoSlug?: string;
}
