import TopBarProgress from 'react-topbar-progress-indicator';

import { DEFAULT_ACCENT_COLOR, DEFAULT_APP_SETTINGS } from '../../src/config';
import initAppearance from '../../src/features/appearance';
import UIStore from '../../src/stores/UIStore';
import { ThemeType, theme } from '../../src/themes';

const progressBarConfig = TopBarProgress.config as jest.Mock;

jest.mock('fs-extra', () => ({
  pathExistsSync: () => false,
  readFileSync: jest.fn(),
}));

jest.mock('../../src/environment', () => ({
  isLinux: false,
  isWindows: true,
}));

const actionListen = jest.fn();

const actions = {
  ui: {
    openDownloads: { listen: actionListen },
    openSettings: { listen: actionListen },
    closeSettings: { listen: actionListen },
    toggleServiceUpdatedInfoBar: { listen: actionListen },
  },
  service: {
    shareSettingsWithServiceProcess: jest.fn(),
  },
};

function stubDocumentForAppearance(): void {
  const mockStyleElement = {
    innerHTML: '',
    remove: jest.fn(),
  };

  global.document = {
    createElement: jest.fn((tag: string) => {
      if (tag === 'style') {
        return mockStyleElement;
      }
      return {
        id: '',
        rel: '',
        type: '',
        href: '',
        remove: jest.fn(),
      };
    }),
    querySelector: jest.fn(() => null),
    head: {
      append: jest.fn(),
      appendChild: jest.fn(),
    },
  } as unknown as Document;
}

describe('fixed accent color', () => {
  beforeEach(() => {
    progressBarConfig.mockClear();
  });

  it('uses #ffd000 for the application accent constant', () => {
    expect(DEFAULT_ACCENT_COLOR).toBe('#ffd000');
  });

  it('builds the UI theme with the fixed accent regardless of saved profile colors', () => {
    const stores = {
      settings: {
        all: {
          app: {
            ...DEFAULT_APP_SETTINGS,
            accentColor: '#7367F0',
            progressbarAccentColor: '#7367F0',
            adaptableDarkMode: false,
            darkMode: false,
            isAppMuted: false,
            showMessageBadgeWhenMuted: false,
          },
        },
        app: {
          darkMode: false,
        },
      },
      router: { push: jest.fn() },
    };

    const ui = new UIStore(stores as never, {} as never, actions as never);

    expect(theme(ThemeType.default, '#7367F0').brandPrimary).toBe('#7367F0');
    expect(ui.theme.brandPrimary).toBe('#ffd000');
    expect(ui.muiTheme.palette?.primary?.main).toBe('#ffd000');
  });

  it('configures the top progress bar with the fixed accent', () => {
    stubDocumentForAppearance();
    const profileAccent = '#7367F0';
    const appSettings = {
      ...DEFAULT_APP_SETTINGS,
      accentColor: profileAccent,
      progressbarAccentColor: profileAccent,
    };

    initAppearance({
      settings: {
        all: { app: appSettings },
        app: appSettings,
      },
      app: { isFullScreen: false },
    });

    expect(progressBarConfig).toHaveBeenCalledWith(
      expect.objectContaining({
        barColors: { '0': '#ffd000' },
      }),
    );
  });
});
