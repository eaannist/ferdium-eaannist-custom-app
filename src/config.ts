// Note: This file has now become devoid of all references to values deduced from the runtime process - all those now live in the `environment.js` file

import ms from 'ms';
import { defineMessages } from 'react-intl';

import { shiftKey } from './environment';

export const DEFAULT_ACCENT_COLOR = '#7367F0';

export const CHECK_INTERVAL = ms('1h'); // How often should we perform checks

export const LOCAL_HOSTNAME = 'localhost';
export const LOCAL_PORT = 46_569;
export const LOCAL_API = 'http://localhost:3000';
export const DEV_FRANZ_API = 'https://dev.franzinfra.com';

export const LIVE_FERDIUM_API = 'https://api.ferdium.org';
export const LIVE_FRANZ_API = 'https://api.franzinfra.com';

// URL used to submit debugger information, see https://github.com/ferdium/debugger
export const DEBUG_API = 'https://debug.ferdium.org';

export const LOCAL_WS_API = 'ws://localhost:3000';
export const DEV_WS_API = 'wss://dev.franzinfra.com';
export const LIVE_WS_API = 'wss://api.franzinfra.com';

export const LOCAL_API_WEBSITE = 'http://localhost:3333';
export const DEV_API_FRANZ_WEBSITE = 'https://meetfranz.com';
export const LIVE_API_FERDIUM_WEBSITE = 'https://ferdium.org';
export const LIVE_API_FERDIUM_LIBRETRANSLATE =
  'https://translator.ferdium.org/translate';

export const LOCAL_TODOS_FRONTEND_URL = 'http://localhost:4000';
export const PRODUCTION_TODOS_FRONTEND_URL = 'https://app.franztodos.com';

export const CDN_URL = 'https://cdn.franzinfra.com';

// Configuration messages for internationalization
export const configMessages = defineMessages({
  // WEBRTC_IP_HANDLING_POLICY
  webrtcExposePublicAndLocal: {
    id: 'config.webrtc.exposePublicAndLocal',
    defaultMessage: 'Expose user public and local IPs',
  },
  webrtcExposePublicOnly: {
    id: 'config.webrtc.exposePublicOnly',
    defaultMessage: 'Expose user public IP, but not expose user local IP',
  },
  webrtcExposePublicAndLocalDefaultRoute: {
    id: 'config.webrtc.exposePublicAndLocalDefaultRoute',
    defaultMessage:
      'Expose user public and local IPs (only use default route used by http)',
  },
  webrtcDoNotExpose: {
    id: 'config.webrtc.doNotExpose',
    defaultMessage: 'Do not expose public or local IPs',
  },

  idleUnload1min: {
    id: 'config.idleUnload.1min',
    defaultMessage: '1 minute',
  },
  idleUnload5min: {
    id: 'config.idleUnload.5min',
    defaultMessage: '5 minutes',
  },
  idleUnload10min: {
    id: 'config.idleUnload.10min',
    defaultMessage: '10 minutes',
  },
  idleUnload30min: {
    id: 'config.idleUnload.30min',
    defaultMessage: '30 minutes',
  },
  idleUnload1hour: {
    id: 'config.idleUnload.1hour',
    defaultMessage: '1 hour',
  },
  notificationPollGrace10sec: {
    id: 'config.notificationPollGrace.10sec',
    defaultMessage: '10 seconds',
  },
  notificationPollGrace20sec: {
    id: 'config.notificationPollGrace.20sec',
    defaultMessage: '20 seconds',
  },
  notificationPollGrace45sec: {
    id: 'config.notificationPollGrace.45sec',
    defaultMessage: '45 seconds',
  },
  notificationPollGrace90sec: {
    id: 'config.notificationPollGrace.90sec',
    defaultMessage: '90 seconds',
  },
  notificationPollInterval1min: {
    id: 'config.notificationPollInterval.1min',
    defaultMessage: '1 minute',
  },
  notificationPollInterval2min: {
    id: 'config.notificationPollInterval.2min',
    defaultMessage: '2 minutes',
  },
  notificationPollInterval5min: {
    id: 'config.notificationPollInterval.5min',
    defaultMessage: '5 minutes',
  },
  notificationPollInterval10min: {
    id: 'config.notificationPollInterval.10min',
    defaultMessage: '10 minutes',
  },

  // NAVIGATION_BAR_BEHAVIOURS
  navigationBarCustom: {
    id: 'config.navigationBar.custom',
    defaultMessage: 'Show navigation bar on custom websites only',
  },
  navigationBarAlways: {
    id: 'config.navigationBar.always',
    defaultMessage: 'Show navigation bar on all services',
  },
  navigationBarNever: {
    id: 'config.navigationBar.never',
    defaultMessage: 'Never show navigation bar',
  },

  // SIDEBAR_WIDTH
  sidebarExtremelySlim: {
    id: 'config.sidebar.extremelySlim',
    defaultMessage: 'Extremely slim sidebar',
  },
  sidebarVerySlim: {
    id: 'config.sidebar.verySlim',
    defaultMessage: 'Very slim sidebar',
  },
  sidebarSlim: {
    id: 'config.sidebar.slim',
    defaultMessage: 'Slim sidebar',
  },
  sidebarNormal: {
    id: 'config.sidebar.normal',
    defaultMessage: 'Normal sidebar',
  },
  sidebarWide: {
    id: 'config.sidebar.wide',
    defaultMessage: 'Wide sidebar',
  },
  sidebarVeryWide: {
    id: 'config.sidebar.veryWide',
    defaultMessage: 'Very wide sidebar',
  },
  sidebarExtremelyWide: {
    id: 'config.sidebar.extremelyWide',
    defaultMessage: 'Extremely wide sidebar',
  },

  // SIDEBAR_SERVICES_LOCATION
  sidebarLocationTopLeft: {
    id: 'config.sidebarLocation.topLeft',
    defaultMessage: 'Top/Left',
  },
  sidebarLocationCenter: {
    id: 'config.sidebarLocation.center',
    defaultMessage: 'Center',
  },
  sidebarLocationBottomRight: {
    id: 'config.sidebarLocation.bottomRight',
    defaultMessage: 'Bottom/Right',
  },

  // ICON_SIZES
  iconSizeVerySmall: {
    id: 'config.iconSize.verySmall',
    defaultMessage: 'Very small icons',
  },
  iconSizeSmall: {
    id: 'config.iconSize.small',
    defaultMessage: 'Small icons',
  },
  iconSizeNormal: {
    id: 'config.iconSize.normal',
    defaultMessage: 'Normal icons',
  },
  iconSizeLarge: {
    id: 'config.iconSize.large',
    defaultMessage: 'Large icons',
  },
  iconSizeVeryLarge: {
    id: 'config.iconSize.veryLarge',
    defaultMessage: 'Very large icons',
  },
});

const defaultWebRTCIPHandlingPolicy = 'default';
const publicWebRTCIPHandlingPolicy = 'default_public_interface_only';
const publicPrivateWebRTCIPHandlingPolicy =
  'default_public_and_private_interfaces';
const disableWebRTCIPHandlingPolicy = 'disable_non_proxied_udp';

// NOTE: For internationalized version, use getI18nConfigObjects().WEBRTC_IP_HANDLING_POLICY
export const WEBRTC_IP_HANDLING_POLICY = {
  [defaultWebRTCIPHandlingPolicy]: 'Expose user public and local IPs',
  [publicWebRTCIPHandlingPolicy]:
    'Expose user public IP, but not expose user local IP',
  [publicPrivateWebRTCIPHandlingPolicy]:
    'Expose user public and local IPs (only use default route used by http)',
  [disableWebRTCIPHandlingPolicy]: 'Do not expose public or local IPs',
};

export const SCREENSHARE_CANCELLED_BY_USER =
  'desktop-capturer-selection__cancel';

// NOTE: For internationalized version, use getI18nConfigObjects().IDLE_UNLOAD_SECONDS
export const IDLE_UNLOAD_SECONDS = {
  60: '1 minute',
  300: '5 minutes',
  600: '10 minutes',
  1800: '30 minutes',
  3600: '1 hour',
};

// NOTE: For internationalized version, use getI18nConfigObjects().NOTIFICATION_POLL_GRACE_SECONDS
export const NOTIFICATION_POLL_GRACE_SECONDS = {
  10: '10 seconds',
  20: '20 seconds',
  45: '45 seconds',
  90: '90 seconds',
};

// NOTE: For internationalized version, use getI18nConfigObjects().NAVIGATION_BAR_BEHAVIOURS
export const NAVIGATION_BAR_BEHAVIOURS = {
  custom: 'Show navigation bar on custom websites only',
  always: 'Show navigation bar on all services',
  never: 'Never show navigation bar',
};

const SEARCH_ENGINE_STARTPAGE = 'startPage';
const SEARCH_ENGINE_GOOGLE = 'google';
const SEARCH_ENGINE_DDG = 'duckDuckGo';
const SEARCH_ENGINE_BING = 'bing';
export const SEARCH_ENGINE_NAMES = {
  [SEARCH_ENGINE_STARTPAGE]: 'Startpage',
  [SEARCH_ENGINE_GOOGLE]: 'Google',
  [SEARCH_ENGINE_DDG]: 'DuckDuckGo',
  [SEARCH_ENGINE_BING]: 'Bing',
};

export const TRANSLATOR_ENGINE_GOOGLE = 'Google';
export const TRANSLATOR_ENGINE_LIBRETRANSLATE = 'LibreTranslate';
export const TRANSLATOR_ENGINE_NAMES = {
  [TRANSLATOR_ENGINE_LIBRETRANSLATE]:
    'Ferdium Translator (Powered by LibreTranslate)',
  [TRANSLATOR_ENGINE_GOOGLE]: 'Google',
};

export const LIBRETRANSLATE_TRANSLATOR_LANGUAGES = {
  ar: 'Arabic',
  zh: 'Chinese',
  en: 'English',
  fr: 'French',
  de: 'German',
  hi: 'Hindi',
  id: 'Indonesian',
  ga: 'Irish',
  it: 'Italian',
  ja: 'Japanese',
  ko: 'Korean',
  pl: 'Polish',
  pt: 'Portuguese',
  ru: 'Russian',
  es: 'Spanish',
  tr: 'Turkish',
  vi: 'Vietnamese',
};

export const GOOGLE_TRANSLATOR_LANGUAGES = {
  af: 'Afrikaans',
  sq: 'Albanian',
  ar: 'Arabic',
  hy: 'Armenian',
  az: 'Azerbaijani',
  eu: 'Basque',
  be: 'Belarusian',
  bn: 'Bengali',
  bs: 'Bosnian',
  bg: 'Bulgarian',
  ca: 'Catalan',
  ceb: 'Cebuano',
  ny: 'Chichewa',
  'zh-cn': 'Chinese Simplified',
  'zh-tw': 'Chinese Traditional',
  co: 'Corsican',
  hr: 'Croatian',
  cs: 'Czech',
  da: 'Danish',
  nl: 'Dutch',
  en: 'English',
  eo: 'Esperanto',
  et: 'Estonian',
  tl: 'Filipino',
  fi: 'Finnish',
  fr: 'French',
  fy: 'Frisian',
  gl: 'Galician',
  ka: 'Georgian',
  de: 'German',
  el: 'Greek',
  gu: 'Gujarati',
  ht: 'Haitian Creole',
  ha: 'Hausa',
  haw: 'Hawaiian',
  iw: 'Hebrew',
  hi: 'Hindi',
  hmn: 'Hmong',
  hu: 'Hungarian',
  is: 'Icelandic',
  ig: 'Igbo',
  id: 'Indonesian',
  ga: 'Irish',
  it: 'Italian',
  ja: 'Japanese',
  jw: 'Javanese',
  kn: 'Kannada',
  kk: 'Kazakh',
  km: 'Khmer',
  ko: 'Korean',
  ku: 'Kurdish (Kurmanji)',
  ky: 'Kyrgyz',
  lo: 'Lao',
  la: 'Latin',
  lv: 'Latvian',
  lt: 'Lithuanian',
  lb: 'Luxembourgish',
  mk: 'Macedonian',
  mg: 'Malagasy',
  ms: 'Malay',
  ml: 'Malayalam',
  mt: 'Maltese',
  mi: 'Maori',
  mr: 'Marathi',
  mn: 'Mongolian',
  my: 'Myanmar (Burmese)',
  ne: 'Nepali',
  no: 'Norwegian',
  ps: 'Pashto',
  fa: 'Persian',
  pl: 'Polish',
  pt: 'Portuguese',
  ma: 'Punjabi',
  ro: 'Romanian',
  ru: 'Russian',
  sm: 'Samoan',
  gd: 'Scots Gaelic',
  sr: 'Serbian',
  st: 'Sesotho',
  sn: 'Shona',
  sd: 'Sindhi',
  si: 'Sinhala',
  sk: 'Slovak',
  sl: 'Slovenian',
  so: 'Somali',
  es: 'Spanish',
  su: 'Sudanese',
  sw: 'Swahili',
  sv: 'Swedish',
  tg: 'Tajik',
  ta: 'Tamil',
  te: 'Telugu',
  th: 'Thai',
  tr: 'Turkish',
  uk: 'Ukrainian',
  ur: 'Urdu',
  uz: 'Uzbek',
  vi: 'Vietnamese',
  cy: 'Welsh',
  xh: 'Xhosa',
  yi: 'Yiddish',
  yo: 'Yoruba',
  zu: 'Zulu',
};

export const SEARCH_ENGINE_URLS = {
  [SEARCH_ENGINE_STARTPAGE]: ({ searchTerm }) =>
    `https://www.startpage.com/sp/search?query=${searchTerm}`,
  [SEARCH_ENGINE_GOOGLE]: ({ searchTerm }) =>
    `https://www.google.com/search?q=${searchTerm}`,
  [SEARCH_ENGINE_DDG]: ({ searchTerm }) =>
    `https://duckduckgo.com/?q=${searchTerm}`,
  [SEARCH_ENGINE_BING]: ({ searchTerm }) =>
    `https://www.bing.com/search?q=${searchTerm}`,
};

export const CUSTOM_TODO_SERVICE = 'isUsingCustomTodoService';

const TODO_TODOIST_URL = 'https://todoist.com/app';
const TODO_FRANZ_TODOS_URL = 'https://app.franztodos.com';
const TODO_TICKTICK_URL = 'https://ticktick.com/signin';
const TODO_MSTODO_URL = 'https://todo.microsoft.com/?app#';
const TODO_HABITICA_URL = 'https://habitica.com/login';
const TODO_NOZBE_URL = 'https://app.nozbe.com/#login';
const TODO_RTM_URL = 'https://www.rememberthemilk.com/';
const TODO_ANYDO_URL = 'https://desktop.any.do/';
const TODO_GOOGLETASKS_URL =
  'https://tasks.google.com/embed/?origin=https%3A%2F%2Fcalendar.google.com&fullWidth=1';
const TODO_GOOGLEKEEP_URL = 'https://keep.google.com/';

export const TODO_SERVICE_RECIPE_IDS = {
  [TODO_TODOIST_URL]: 'todoist',
  [TODO_FRANZ_TODOS_URL]: 'franz-todos',
  [TODO_TICKTICK_URL]: 'TickTick',
  [TODO_MSTODO_URL]: 'mstodo',
  [TODO_HABITICA_URL]: 'habitica',
  [TODO_ANYDO_URL]: 'anydo',
  [TODO_GOOGLEKEEP_URL]: 'googlekeep',
};

export const TODO_APPS = {
  [TODO_TODOIST_URL]: 'Todoist',
  [TODO_FRANZ_TODOS_URL]: 'Franz Todo',
  [TODO_TICKTICK_URL]: 'TickTick',
  [TODO_MSTODO_URL]: 'Microsoft To Do',
  [TODO_HABITICA_URL]: 'Habitica',
  [TODO_NOZBE_URL]: 'Nozbe',
  [TODO_RTM_URL]: 'Remember The Milk',
  [TODO_ANYDO_URL]: 'Any.do',
  [TODO_GOOGLETASKS_URL]: 'Google Tasks',
  [TODO_GOOGLEKEEP_URL]: 'Google Keep',
  [CUSTOM_TODO_SERVICE]: 'Other service',
};

// NOTE: For internationalized version, use getI18nConfigObjects().SIDEBAR_WIDTH
export const SIDEBAR_WIDTH = {
  35: 'Extremely slim sidebar',
  45: 'Very slim sidebar',
  55: 'Slim sidebar',
  68: 'Normal sidebar',
  80: 'Wide sidebar',
  90: 'Very wide sidebar',
  100: 'Extremely wide sidebar',
};

export const SIDEBAR_SERVICES_LOCATION_TOPLEFT = 0;
export const SIDEBAR_SERVICES_LOCATION_CENTER = 1;
export const SIDEBAR_SERVICES_LOCATION_BOTTOMRIGHT = 2;
// NOTE: For internationalized version, use getI18nConfigObjects().SIDEBAR_SERVICES_LOCATION
export const SIDEBAR_SERVICES_LOCATION = {
  [SIDEBAR_SERVICES_LOCATION_TOPLEFT]: 'Top/Left',
  [SIDEBAR_SERVICES_LOCATION_CENTER]: 'Center',
  [SIDEBAR_SERVICES_LOCATION_BOTTOMRIGHT]: 'Bottom/Right',
};

export const WEBVIEW_PADDING_SIZE_MIN = 0;
export const WEBVIEW_PADDING_SIZE_XS = 2;
export const WEBVIEW_PADDING_SIZE_SMALL = 4;
export const WEBVIEW_PADDING_SIZE_DEFAULT = 6;
export const WEBVIEW_PADDING_SIZE_LARGE = 8;
export const WEBVIEW_PADDING_SIZE_XL = 10;
export const WEBVIEW_PADDING_SIZE_MAX = 12;
export const WEBVIEW_PADDING_SIZES = {
  [WEBVIEW_PADDING_SIZE_MIN]: 'None',
  [WEBVIEW_PADDING_SIZE_XS]: 'Very small',
  [WEBVIEW_PADDING_SIZE_SMALL]: 'Small',
  [WEBVIEW_PADDING_SIZE_DEFAULT]: 'Normal',
  [WEBVIEW_PADDING_SIZE_LARGE]: 'Large',
  [WEBVIEW_PADDING_SIZE_XL]: 'Very large',
  [WEBVIEW_PADDING_SIZE_MAX]: 'Extremely large',
};

export const SERVICE_WEBVIEW_BORDER_RADIUS_MIN = 0;
export const SERVICE_WEBVIEW_BORDER_RADIUS_XS = 2;
export const SERVICE_WEBVIEW_BORDER_RADIUS_SMALL = 4;
export const SERVICE_WEBVIEW_BORDER_RADIUS_DEFAULT = 6;
export const SERVICE_WEBVIEW_BORDER_RADIUS_LARGE = 8;
export const SERVICE_WEBVIEW_BORDER_RADIUS_XL = 10;
export const SERVICE_WEBVIEW_BORDER_RADIUS_MAX = 12;
export const SERVICE_WEBVIEW_BORDER_RADII = {
  [SERVICE_WEBVIEW_BORDER_RADIUS_MIN]: 'None',
  [SERVICE_WEBVIEW_BORDER_RADIUS_XS]: 'Very small',
  [SERVICE_WEBVIEW_BORDER_RADIUS_SMALL]: 'Small',
  [SERVICE_WEBVIEW_BORDER_RADIUS_DEFAULT]: 'Normal',
  [SERVICE_WEBVIEW_BORDER_RADIUS_LARGE]: 'Large',
  [SERVICE_WEBVIEW_BORDER_RADIUS_XL]: 'Very large',
  [SERVICE_WEBVIEW_BORDER_RADIUS_MAX]: 'Extremely large',
};

// NOTE: For internationalized version, use getI18nConfigObjects().ICON_SIZES
export const ICON_SIZES = {
  0: 'Very small icons',
  10: 'Small icons',
  20: 'Normal icons',
  30: 'Large icons',
  40: 'Very large icons',
};
// We need a bias to push all icon sizes into positive numbers
// otherwise the settings screen won't sort the sizes correctly.
// The bias should always be the "Normal icons" value
export const iconSizeBias = 20;

export const DEFAULT_WINDOW_OPTIONS = {
  width: 800,
  height: 600,
  x: 0,
  y: 0,
};

export const GITHUB_FRANZ_URL = 'https://github.com/meetfranz';
export const GITHUB_FERDIUM_URL = 'https://github.com/ferdium';
export const FERDIUM_SERVICE_REQUEST = `${GITHUB_FERDIUM_URL}/ferdium-app/issues`;
export const FERDIUM_TRANSLATION = 'https://crowdin.com/project/ferdium-app';
export const FERDIUM_DEV_DOCS =
  'https://github.com/ferdium/ferdium-recipes/blob/main/docs/integration.md';

export const FILE_SYSTEM_SETTINGS_TYPES = ['app', 'proxy', 'shortcuts'];

export const LOCAL_SERVER = 'You are using Ferdium without a server';
export const SERVER_NOT_LOADED = 'Ferdium::SERVER_NOT_LOADED';

export const ALLOWED_PROTOCOLS = ['https:', 'http:', 'ftp:', 'ferdium:'];

export const DEFAULT_TODOS_WIDTH = 300;
export const TODOS_MIN_WIDTH = 200;
export const DEFAULT_TODOS_VISIBLE = false;
export const DEFAULT_IS_TODO_FEATURE_ENABLED_BY_USER = false;
export const TODOS_PARTITION_ID = 'persist:todos';

export const CUSTOM_WEBSITE_RECIPE_ID = 'franz-custom-website';

export const DEFAULT_SERVICE_ORDER = 99; // something high enough that it gets added to the end of the already-added services on the left sidebar

export const DEFAULT_LOADER_COLOR = '#FFFFFF';

export interface IServiceGroup {
  id: string;
  name: string;
  color: string;
  collapsed: boolean;
  order: number;
}

export const SERVICE_GROUP_COLORS = [
  '#e53935',
  '#d81b60',
  '#8e24aa',
  '#3949ab',
  '#00897b',
  '#43a047',
  '#f4511e',
  '#6d4c41',
] as const;

export const DEFAULT_APP_SETTINGS = {
  autoLaunchOnStart: false,
  autoLaunchInBackground: false,
  runInBackground: true,
  reloadAfterResume: true,
  reloadAfterResumeTime: 10,
  enableSystemTray: true,
  startMinimized: false,
  confirmOnQuit: false,
  minimizeToSystemTray: false,
  closeToSystemTray: false,
  privateNotifications: false,
  notificationTimeoutSeconds: 6,
  clipboardNotifications: true,
  notifyTaskBarOnMessage: false,
  showDisabledServices: true,
  isTwoFactorAutoCatcherEnabled: false,
  twoFactorAutoCatcherMatcher: 'token, code, sms, verify',
  showServiceName: false,
  showMessageBadgeWhenMuted: true,
  showDragArea: false,
  enableSpellchecking: true,
  enableTranslator: false,
  spellcheckerLanguage: 'en-us',
  darkMode: false,
  navigationBarManualActive: false,
  webviewPaddingSize: WEBVIEW_PADDING_SIZE_DEFAULT,
  serviceWebviewBorderRadius: SERVICE_WEBVIEW_BORDER_RADIUS_DEFAULT,
  fallbackLocale: 'en-US',
  beta: false,
  isAppMuted: false,
  enableGPUAcceleration: true,
  enableGlobalHideShortcut: false,

  // Ferdium specific options
  server: LIVE_FERDIUM_API,
  predefinedTodoServer: TODO_TODOIST_URL,
  autohideMenuBar: false,
  isLockingFeatureEnabled: false,
  locked: false,
  lockedPassword: '',
  useTouchIdToUnlock: true,
  scheduledDNDEnabled: false,
  scheduledDNDStart: '17:00',
  scheduledDNDEnd: '09:00',
  idleUnloadSeconds: '300',
  notificationPollEnabled: true,
  notificationPollIntervalSeconds: '120',
  notificationPollGraceSeconds: '20',
  inactivityLock: 0,
  automaticUpdates: true,
  userAgentPref: '',
  downloadFolderPath: '',
  adaptableDarkMode: true,
  accentColor: DEFAULT_ACCENT_COLOR,
  progressbarAccentColor: DEFAULT_ACCENT_COLOR,
  serviceRibbonWidth: 68,
  sidebarServicesLocation: SIDEBAR_SERVICES_LOCATION_TOPLEFT,
  iconSize: iconSizeBias,
  sentry: false,
  navigationBarBehaviour: 'custom',
  webRTCIPHandlingPolicy: disableWebRTCIPHandlingPolicy,
  searchEngine: SEARCH_ENGINE_STARTPAGE,
  translatorLanguage: 'en',
  translatorEngine: TRANSLATOR_ENGINE_LIBRETRANSLATE,
  useHorizontalStyle: false,
  hideCollapseButton: false,
  isMenuCollapsed: false,
  hideRecipesButton: false,
  useGrayscaleServices: false,
  grayscaleServicesDim: 50,
  hideNotificationsButton: false,
  hideSettingsButton: false,
  hideDownloadButton: false,
  liftSingleInstanceLock: false,
  enableLongPressServiceHint: false,
  isTodosFeatureEnabled: false,
  customTodoServer: '',
  locale: 'en-US',
  useSelfSignedCertificates: false,
  sandboxServices: true,
  serviceGroups: [] as IServiceGroup[],
};

export const DEFAULT_SERVICE_SETTINGS = {
  isEnabled: true,
  isNotificationEnabled: true,
  sleepModeEnabled: true,
  isBadgeEnabled: true,
  isMediaBadgeEnabled: false,
  trapLinkClicks: false,
  useFavicon: false,
  isMuted: false,
  customIcon: false,
  isProgressbarEnabled: false,
  // Note: Do NOT change these default values. If they change, then the corresponding changes in the recipes needs to be done
  hasDirectMessages: true,
  hasIndirectMessages: false,
  hasNotificationSound: false,
  hasTeamId: false,
  hasCustomUrl: false,
  hasHostedOption: false,
  allowFavoritesDelineationInUnreadCount: false,
  disablewebsecurity: false,
  spellcheckerLanguage: false,
  onlyShowFavoritesInUnreadCount: false,
  isProxyFeatureEnabled: false,
  proxyHost: '',
  proxyPort: 0,
  proxyUser: '',
  proxyPassword: '',
  iconHue: 0,
  iconSaturation: 100,
  iconTint: 0,
  groupId: '',
};

export const DEFAULT_SHORTCUTS = {
  activateNextService: 'Ctrl+tab',
  activatePreviousService: `Ctrl+${shiftKey()}+tab`,
  activateServiceUsesAlt: false,
};

// Helper function to get internationalized config objects
export const getI18nConfigObjects = (intl: any) => ({
  WEBRTC_IP_HANDLING_POLICY: {
    [defaultWebRTCIPHandlingPolicy]: intl.formatMessage(
      configMessages.webrtcExposePublicAndLocal,
    ),
    [publicWebRTCIPHandlingPolicy]: intl.formatMessage(
      configMessages.webrtcExposePublicOnly,
    ),
    [publicPrivateWebRTCIPHandlingPolicy]: intl.formatMessage(
      configMessages.webrtcExposePublicAndLocalDefaultRoute,
    ),
    [disableWebRTCIPHandlingPolicy]: intl.formatMessage(
      configMessages.webrtcDoNotExpose,
    ),
  },

  IDLE_UNLOAD_SECONDS: {
    60: intl.formatMessage(configMessages.idleUnload1min),
    300: intl.formatMessage(configMessages.idleUnload5min),
    600: intl.formatMessage(configMessages.idleUnload10min),
    1800: intl.formatMessage(configMessages.idleUnload30min),
    3600: intl.formatMessage(configMessages.idleUnload1hour),
  },

  NOTIFICATION_POLL_GRACE_SECONDS: {
    10: intl.formatMessage(configMessages.notificationPollGrace10sec),
    20: intl.formatMessage(configMessages.notificationPollGrace20sec),
    45: intl.formatMessage(configMessages.notificationPollGrace45sec),
    90: intl.formatMessage(configMessages.notificationPollGrace90sec),
  },

  NOTIFICATION_POLL_INTERVAL_SECONDS: {
    60: intl.formatMessage(configMessages.notificationPollInterval1min),
    120: intl.formatMessage(configMessages.notificationPollInterval2min),
    300: intl.formatMessage(configMessages.notificationPollInterval5min),
    600: intl.formatMessage(configMessages.notificationPollInterval10min),
  },

  NAVIGATION_BAR_BEHAVIOURS: {
    custom: intl.formatMessage(configMessages.navigationBarCustom),
    always: intl.formatMessage(configMessages.navigationBarAlways),
    never: intl.formatMessage(configMessages.navigationBarNever),
  },

  SIDEBAR_WIDTH: {
    35: intl.formatMessage(configMessages.sidebarExtremelySlim),
    45: intl.formatMessage(configMessages.sidebarVerySlim),
    55: intl.formatMessage(configMessages.sidebarSlim),
    68: intl.formatMessage(configMessages.sidebarNormal),
    80: intl.formatMessage(configMessages.sidebarWide),
    90: intl.formatMessage(configMessages.sidebarVeryWide),
    100: intl.formatMessage(configMessages.sidebarExtremelyWide),
  },

  SIDEBAR_SERVICES_LOCATION: {
    [SIDEBAR_SERVICES_LOCATION_TOPLEFT]: intl.formatMessage(
      configMessages.sidebarLocationTopLeft,
    ),
    [SIDEBAR_SERVICES_LOCATION_CENTER]: intl.formatMessage(
      configMessages.sidebarLocationCenter,
    ),
    [SIDEBAR_SERVICES_LOCATION_BOTTOMRIGHT]: intl.formatMessage(
      configMessages.sidebarLocationBottomRight,
    ),
  },

  ICON_SIZES: {
    0: intl.formatMessage(configMessages.iconSizeVerySmall),
    10: intl.formatMessage(configMessages.iconSizeSmall),
    20: intl.formatMessage(configMessages.iconSizeNormal),
    30: intl.formatMessage(configMessages.iconSizeLarge),
    40: intl.formatMessage(configMessages.iconSizeVeryLarge),
  },
});
