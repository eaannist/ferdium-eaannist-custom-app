import color from 'color';
import { reaction } from 'mobx';
import TopBarProgress from 'react-topbar-progress-indicator';

import { pathExistsSync, readFileSync } from 'fs-extra';
import {
  DEFAULT_ACCENT_COLOR,
  SERVICE_WEBVIEW_BORDER_RADIUS_DEFAULT,
  SERVICE_WEBVIEW_BORDER_RADIUS_MAX,
  SERVICE_WEBVIEW_BORDER_RADIUS_MIN,
  SIDEBAR_SERVICES_LOCATION_BOTTOMRIGHT,
  SIDEBAR_SERVICES_LOCATION_CENTER,
  SIDEBAR_SERVICES_LOCATION_TOPLEFT,
  WEBVIEW_PADDING_SIZE_DEFAULT,
  WEBVIEW_PADDING_SIZE_MAX,
  WEBVIEW_PADDING_SIZE_MIN,
  iconSizeBias,
} from '../../config';
import { userDataPath } from '../../environment-remote';

const STYLE_ELEMENT_ID = 'custom-appearance-style';

const WEBVIEW_PADDING_VAR = 'var(--webview-padding)';

const normalizeWebviewPaddingSize = paddingSize => {
  const value = Number(paddingSize);

  if (!Number.isFinite(value)) {
    return WEBVIEW_PADDING_SIZE_DEFAULT;
  }

  return Math.min(
    WEBVIEW_PADDING_SIZE_MAX,
    Math.max(WEBVIEW_PADDING_SIZE_MIN, value),
  );
};

const normalizeServiceWebviewBorderRadius = borderRadius => {
  const value = Number(borderRadius);

  if (!Number.isFinite(value)) {
    return SERVICE_WEBVIEW_BORDER_RADIUS_DEFAULT;
  }

  return Math.min(
    SERVICE_WEBVIEW_BORDER_RADIUS_MAX,
    Math.max(SERVICE_WEBVIEW_BORDER_RADIUS_MIN, value),
  );
};

const createStyleElement = () => {
  const styles = document.createElement('style');
  styles.id = STYLE_ELEMENT_ID;

  document.querySelector('head')?.append(styles);
};

const setAppearance = style => {
  const styleElement = document.querySelector(`#${STYLE_ELEMENT_ID}`);

  if (styleElement) {
    styleElement.innerHTML = style;
  }
};

// See https://github.com/Qix-/color/issues/53#issuecomment-656590710
const darkenAbsolute = (originalColor, absoluteChange) => {
  const originalLightness = originalColor.lightness();
  return originalColor.lightness(originalLightness - absoluteChange);
};

const generateUserCustomCSS = () => {
  const path = userDataPath('config', 'custom.css');
  return pathExistsSync(path) ? readFileSync(path).toString() : '';
};

const generateAccentStyle = accentColorStr => {
  let resolvedAccent = accentColorStr;
  let accentColor;
  try {
    accentColor = color(resolvedAccent);
  } catch {
    resolvedAccent = DEFAULT_ACCENT_COLOR;
    accentColor = color(resolvedAccent);
  }
  const darkerColorStr = darkenAbsolute(accentColor, 5).hex();
  return `
    .theme__dark .app .sidebar .sidebar__button.is-muted,
    .theme__dark .app .sidebar .sidebar__button.is-active,
    .sidebar .sidebar__button.is-muted,
    .sidebar .sidebar__button.is-active,
    .settings .account .invoices .invoices__action button,
    .settings-navigation .settings-navigation__link.is-active .badge,
    a.link,
    button.link,
    .auth .welcome .button:hover,
    .auth .welcome .button__inverted,
    .franz-form .franz-form__radio.is-selected,
    .theme__dark .franz-form__button.franz-form__button--inverted,
    .franz-form__button.franz-form__button--inverted {
      color: ${resolvedAccent};
    }

    a.button,
    button.button,
    .info-bar,
    .info-bar.info-bar--primary,
    .infobox.infobox--primary,
    .theme__dark .badge.badge--primary,
    .badge.badge--primary,
    .content-tabs .content-tabs__tabs .content-tabs__item.is-active,
    #electron-app-title-bar .toolbar-dropdown:not(.open) > .toolbar-button > button:hover,
    #electron-app-title-bar .list-item.selected .menu-item,
    #electron-app-title-bar .list-item.selected:focus .menu-item,
    .theme__dark .quick-switch .active,
    .franz-form .franz-form__toggle-wrapper .franz-form__toggle.is-active .franz-form__toggle-button,
    .theme__dark .franz-form__button,
    .franz-form__button,
    .ferdium__fab,
    .franz-form .franz-form__slider-wrapper .slider::-webkit-slider-thumb,
    span.loader div > div > div {
      background: ${resolvedAccent};
    }

    a.button,
    button.button,
    .info-bar.info-bar--primary,
    .infobox.infobox--primary,
    .theme__dark .badge.badge--primary,
    .badge.badge--primary,
    .content-tabs .content-tabs__tabs .content-tabs__item.is-active,
    #electron-app-title-bar .toolbar-dropdown:not(.open) > .toolbar-button > button:hover,
    #electron-app-title-bar .list-item.selected .menu-item,
    #electron-app-title-bar .list-item.selected:focus .menu-item,
    .theme__dark .franz-form__button,
    .franz-form__button {
      color: #1a1a1a;
    }

    .settings .settings__header .separator {
      border-right-color: ${resolvedAccent};
    }

    a.button:hover, button.button:hover {
      background: ${darkenAbsolute(accentColor, 10).hex()};
    }

    .franz-form__button:hover,
    .franz-form__button.franz-form__button--inverted:hover,
    .theme__dark .franz-form__button:hover,
    .theme__dark .franz-form__button.franz-form__button--inverted:hover {
      background: ${darkerColorStr};
    }

    .franz-form__button:active,
    .theme__dark .franz-form__button:active {
      background: ${darkerColorStr};
    }

    .theme__dark .franz-form__button.franz-form__button--inverted,
    .franz-form__button.franz-form__button--inverted {
      background: none;
      border-color: ${resolvedAccent};
    }

    .tab-item.is-active {
      background: ${accentColor.lightness(90).hex()};
    }
  `;
};

const generateWebviewLayoutStyle = (paddingSize, borderRadius) => {
  return `
    :root {
      --webview-padding: ${normalizeWebviewPaddingSize(paddingSize)}px;
      --service-webview-border-radius: ${normalizeServiceWebviewBorderRadius(
        borderRadius,
      )}px;
    }
  `;
};

const generateServiceRibbonWidthStyle = (
  widthStr,
  iconSizeStr,
  sidebarServicesLocation,
  useGrayscaleServices,
  grayscaleServicesDim,
) => {
  const width = Number(widthStr);
  const iconSize = Number(iconSizeStr) - iconSizeBias;
  const tabItemWidthBias = 1;

  // Due to the lowest values for SIDEBAR_WIDTH and ICON_SIZES, this can be computed to a negative value
  const minimumAdjustedIconSize = Math.max(width / 2 + iconSize, 2);

  let sidebarServicesAlignment;
  switch (sidebarServicesLocation) {
    case SIDEBAR_SERVICES_LOCATION_TOPLEFT: {
      sidebarServicesAlignment = 'flex-start';
      break;
    }
    case SIDEBAR_SERVICES_LOCATION_CENTER: {
      sidebarServicesAlignment = 'center';
      break;
    }
    case SIDEBAR_SERVICES_LOCATION_BOTTOMRIGHT: {
      sidebarServicesAlignment = 'flex-end';
      break;
    }
    default: {
      sidebarServicesAlignment = 'flex-start';
      break;
    }
  }
  const overflowSafeSidebarServicesAlignment =
    sidebarServicesAlignment === 'flex-start'
      ? sidebarServicesAlignment
      : `safe ${sidebarServicesAlignment}`;

  const graysacleServices = `filter: grayscale(1);
  opacity: ${grayscaleServicesDim}%;`;

  const webviewInset = WEBVIEW_PADDING_VAR;

  return `
    .sidebar {
      width: calc(${width}px + ${WEBVIEW_PADDING_VAR}) !important;
    }
    .sidebar .tabs {
      justify-content: ${overflowSafeSidebarServicesAlignment};
    }
    .tab-item {
      width: ${width}px !important;
      height: ${width - tabItemWidthBias}px !important;
      min-height: ${width - tabItemWidthBias}px !important;
      flex-shrink: 0;
    }
    .tab-item .tab-item__icon {
      width: ${minimumAdjustedIconSize}px !important;
      ${useGrayscaleServices ? graysacleServices : null},
    }
    .sidebar__button {
      align-items: center;
      align-self: flex-end;
      display: flex;
      font-size: ${width / 3}px !important;
      justify-content: center;
      width: ${width}px !important;
    }
    .app .app__service {
      padding: ${webviewInset} !important;
    }
    .todos__todos-panel--expanded {
      width: calc(100% - ${300 + width}px) !important;
    }
  `;
};

const removeVerticalStylesheetIfPresent = () => {
  const link = document.querySelector('#vertical-style');
  if (link) {
    link.remove();
  }
};

const generateShowDragAreaStyle = accentColor => {
  return `
    .sidebar {
      padding-top: 0px !important;
    }
    .window-draggable {
      position: initial;
      background-color: ${accentColor};
    }
    #root {
      /** Remove 28px from app height, otherwise the page will be too high */
      height: calc(100% - 28px);
    }
  `;
};

const generateCompactWorkspaceDrawerStyle = (
  widthStr,
  useCompactWorkspaceDrawer,
  shouldShowDragArea,
  isFullScreen,
) => {
  if (!useCompactWorkspaceDrawer) {
    return '';
  }

  const width = Number(widthStr);
  const tabItemWidthBias = 1;
  const itemHeight = width - tabItemWidthBias;
  const compactDrawerWidth = `calc(${width}px + ${WEBVIEW_PADDING_VAR})`;
  const darwinWorkspaceDrawerTopInset = isFullScreen
    ? 2
    : shouldShowDragArea
      ? 0
      : 29;

  return `
  .app--compact-workspace {
    --workspace-drawer-width: ${compactDrawerWidth} !important;
  }
  .workspaces-drawer.compact {
    width: ${compactDrawerWidth} !important;
  }
  .darwin .workspaces-drawer.compact {
    padding-top: ${darwinWorkspaceDrawerTopInset}px !important;
  }
  .workspaces-drawer [data-tooltip-id="tooltip-workspaces-drawer"].compact {
    height: ${itemHeight}px !important;
    min-height: ${itemHeight}px !important;
  }
  .app__service > div[class*="WorkspaceSwitchingIndicator-wrapper"] {
    width: calc(100% - ${width}px - ${WEBVIEW_PADDING_VAR}) !important;
  }
  `;
};

let isChangingDrawerSettings = false;
let drawerSettingsTimeout: NodeJS.Timeout | null = null;

const generateWorkspaceDrawerTransform = () => {
  // Workspace drawer removed (GRP-2); do not offset app__content (that hid the sidebar).
  return '';
};

const generateOpenWorkspaceStyle = () => {
  return `
  .app .app__content {
    width: 100% !important;
    transform: translateX(0px) !important;
  }
  .sidebar__button--workspaces {
    display: none;
  }
  `;
};

const generateAppContentTransition = alwaysShowWorkspaces => {
  const reducedMotionQuery = window?.matchMedia?.(
    '(prefers-reduced-motion: no-preference)',
  );
  const widthTransition = reducedMotionQuery?.matches
    ? 'width 0.5s ease'
    : 'none';

  // Disable all transitions when changing drawer settings
  if (isChangingDrawerSettings) {
    return `
  .app .app__content {
    transition: none !important;
  }
  `;
  }

  // Only add width transition when Always Show is active to prevent bounce
  const transitionValue = alwaysShowWorkspaces
    ? `transform 0.5s ease, ${widthTransition}`
    : 'transform 0.5s ease';

  return `
  .app .app__content {
    transition: ${transitionValue} !important;
  }
  `;
};

const generateStyle = (settings, app) => {
  let style = '';

  const alwaysShowWorkspaces = false;
  const useCompactWorkspaceDrawer = false;

  const accentColor = DEFAULT_ACCENT_COLOR;

  const {
    serviceRibbonWidth,
    sidebarServicesLocation,
    useGrayscaleServices,
    grayscaleServicesDim,
    iconSize,
    showDragArea,
    webviewPaddingSize,
    serviceWebviewBorderRadius,
  } = settings;

  const { isFullScreen } = app;

  const shouldShowDragArea = showDragArea && !isFullScreen;

  style += generateWebviewLayoutStyle(
    webviewPaddingSize,
    serviceWebviewBorderRadius,
  );

  style += generateAccentStyle(accentColor);

  removeVerticalStylesheetIfPresent();

  style += generateServiceRibbonWidthStyle(
    serviceRibbonWidth,
    iconSize,
    sidebarServicesLocation,
    useGrayscaleServices,
    grayscaleServicesDim,
  );

  style += generateCompactWorkspaceDrawerStyle(
    serviceRibbonWidth,
    useCompactWorkspaceDrawer,
    shouldShowDragArea,
    isFullScreen,
  );

  style += generateWorkspaceDrawerTransform();

  if (shouldShowDragArea) {
    style += generateShowDragAreaStyle(accentColor);
  }
  if (alwaysShowWorkspaces) {
    style += generateOpenWorkspaceStyle();
  }

  // Always add transition to app__content for smooth animations
  style += generateAppContentTransition(alwaysShowWorkspaces);

  style += generateUserCustomCSS();

  return style;
};

const updateProgressbar = () => {
  TopBarProgress.config({
    barThickness: 4,
    barColors: {
      '0': DEFAULT_ACCENT_COLOR,
    },
    shadowBlur: 5,
  });
};

const updateStyle = (settings, app) => {
  const appSettings = settings.all?.app ?? settings;
  const style = generateStyle(appSettings, app);
  setAppearance(style);
  updateProgressbar();
};

export default function initAppearance(stores) {
  const { settings, app } = stores;
  createStyleElement();
  updateProgressbar();

  // Track drawer settings changes (ribbon width and compact mode) to disable transition temporarily
  reaction(
    () => [settings.all.app.serviceRibbonWidth],
    () => {
      if (drawerSettingsTimeout) {
        clearTimeout(drawerSettingsTimeout);
      }
      isChangingDrawerSettings = true;
      updateStyle(settings, app);

      drawerSettingsTimeout = setTimeout(() => {
        isChangingDrawerSettings = false;
        updateStyle(settings, app);
      }, 50);
    },
  );

  // Update style when settings change
  reaction(
    () => [
      settings.all.app.iconSize,
      settings.all.app.showDragArea,
      settings.all.app.sidebarServicesLocation,
      settings.all.app.useGrayscaleServices,
      settings.all.app.grayscaleServicesDim,
      settings.all.app.webviewPaddingSize,
      settings.all.app.serviceWebviewBorderRadius,
      app.isFullScreen,
    ],
    () => {
      updateStyle(settings, app);
    },
    { fireImmediately: true },
  );
}
