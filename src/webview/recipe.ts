/* eslint-disable global-require */
/* eslint-disable import/no-dynamic-require */

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { contextBridge, ipcRenderer } from 'electron';
import { pathExistsSync } from 'fs-extra';
import { noop } from 'lodash';
import { autorun, computed, makeObservable, observable } from 'mobx';

import AutomaticLanguageDetection from './AutomaticLanguageDetection';

import RecipeWebview from './lib/RecipeWebview';
import Userscript from './lib/Userscript';

import BadgeHandler from './badge';
import contextMenu from './contextMenu';
import DialogTitleHandler from './dialogTitle';
import FindInPage from './find';
import {
  NotificationsHandler,
  notificationsClassDefinition,
} from './notifications';
import { getDisplayMediaSelector, screenShareJs } from './screenshare';
import SessionHandler from './sessionHandler';
import {
  getSpellcheckerLocaleByFuzzyIdentifier,
  switchDict,
} from './spellchecker';
import { windowOpenShim } from './windowOpenShim';

import type { AppStore } from '../@types/stores.types';
import { DEFAULT_APP_SETTINGS } from '../config';
import { cleanseJSObject, ifUndefined, safeParseInt } from '../jsUtils';
import type Service from '../models/Service';

// Some pages call chrome.runtime.sendMessage. In a webview that object is
// missing, and assigning onto it aborts this preload before notifications
// and recipe polling are installed.
type ChromeWindow = Window & {
  chrome?: {
    runtime?: {
      sendMessage?: (...args: unknown[]) => void;
    };
  };
};

try {
  const chromeWindow = window as ChromeWindow;
  const chromeApi = chromeWindow.chrome ?? {};
  chromeWindow.chrome = chromeApi;
  chromeApi.runtime = chromeApi.runtime ?? {};
  chromeApi.runtime.sendMessage = noop;
} catch {
  // A broken chrome object must not abort the preload.
}

const debug = require('../preload-safe-debug')('Ferdium:Plugin');

const badgeHandler = new BadgeHandler();

const dialogTitleHandler = new DialogTitleHandler();

const sessionHandler = new SessionHandler();

const notificationsHandler = new NotificationsHandler();

// We can't override APIs here, so we first expose functions via 'window.ferdium',
// then overwrite the corresponding field of the window object by injected JS.
contextBridge.exposeInMainWorld('ferdium', {
  // Called by the page-world window.open replacement (see windowOpenShim.ts)
  // for URLs that belong in the user's default browser. Real popups never
  // come through here: they are created natively so the page keeps a genuine
  // WindowProxy, and the main process' window open handler routes them.
  open: (url: string) => {
    debug('window.open (external)', url);
    if (typeof url === 'string' && url !== '') {
      ipcRenderer.sendToHost('new-window', url);
    }
  },
  setBadge: (
    direct: string | number | null | undefined,
    indirect: string | number | null | undefined,
  ) => badgeHandler.setBadge(direct, indirect),
  safeParseInt: (text: string | number | null | undefined) =>
    safeParseInt(text),
  setDialogTitle: (title: string | null | undefined) =>
    dialogTitleHandler.setDialogTitle(title),
  displayNotification: (title: string, options: any) => {
    return notificationsHandler.displayNotification(
      title,
      // The following line is needed so that a proper clone of the "options" object is made.
      // This line was causing issues with some services.
      cleanseJSObject(options),
    );
  },
  getDisplayMediaSelector,
});

// WebAuthn/passkey support on Linux.
// Expose the IPC bridge and inject the page script into the main world
// BEFORE page scripts run, so navigator.credentials is patched in time.
if (process.platform === 'linux') {
  contextBridge.exposeInMainWorld('electronWebAuthn', {
    create: (options: any) => ipcRenderer.invoke('webauthn:create', options),
    get: (options: any) => ipcRenderer.invoke('webauthn:get', options),
    hasCredentials: (rpId: string) =>
      ipcRenderer.invoke('webauthn:hasCredentials', rpId),
  });

  // Inject page script at document-start (before any page JS).
  // The <script> element runs in the main world (world 0), not the
  // isolated preload world, which is what we need for monkey-patching.
  const { webauthnPageScript } = require('electron-webauthn-linux');
  process.once('document-start', () => {
    const script = document.createElement('script');
    script.textContent = webauthnPageScript;
    document.documentElement.append(script);
    script.remove();
  });
}

let pageShimsInjected = false;

function injectPageShims(): void {
  if (pageShimsInjected) {
    return;
  }

  const root = document.documentElement ?? document.head;
  if (!root) {
    return;
  }

  pageShimsInjected = true;

  const script = document.createElement('script');
  script.textContent = [
    windowOpenShim,
    notificationsClassDefinition,
    screenShareJs,
  ].join('\n');
  root.append(script);
  script.remove();
}

if (document.documentElement) {
  injectPageShims();
} else {
  process.once('document-start', injectPageShims);
}

class RecipeController {
  @observable settings: {
    overrideSpellcheckerLanguage: boolean;
    app: AppStore;
    service: Service;
  } = {
    overrideSpellcheckerLanguage: false,
    // @ts-expect-error Fix this
    app: DEFAULT_APP_SETTINGS,
    // @ts-expect-error Fix this
    service: {
      spellcheckerLanguage: '',
    },
  };

  ipcEvents = {
    'initialize-recipe': 'loadRecipeModule',
    'settings-update': 'updateAppSettings',
    'service-settings-update': 'updateServiceSettings',
    'get-service-id': 'serviceIdEcho',
    'find-in-page': 'openFindInPage',
    'toggle-to-talk': 'toggleToTalk',
  };

  recipe: RecipeWebview | null = null;

  userscript: Userscript | null = null;

  constructor() {
    makeObservable(this);

    this.initialize();
  }

  @computed get spellcheckerLanguage() {
    return ifUndefined<string>(
      this.settings.service.spellcheckerLanguage,
      this.settings.app.spellcheckerLanguage,
    );
  }

  findInPage: FindInPage | null = null;

  automaticLanguageDetection = new AutomaticLanguageDetection({
    detectLanguage: sample =>
      ipcRenderer.invoke('detect-language', {
        sample,
      }),
    getServiceId: () => this.settings.service.id,
    resolveSpellcheckerLocale: getSpellcheckerLocaleByFuzzyIdentifier,
    switchDictionary: switchDict,
  });

  async initialize() {
    for (const channel of Object.keys(this.ipcEvents)) {
      ipcRenderer.on(channel, (...args) => {
        debug('Received IPC event for channel', channel, 'with', ...args);
        this[this.ipcEvents[channel]](...args);
      });
    }

    debug('Send "hello" to host');
    setTimeout(() => ipcRenderer.sendToHost('hello'), 100);

    contextMenu(
      () => this.settings.app.enableSpellchecking,
      () => this.settings.app.spellcheckerLanguage,
      () => this.spellcheckerLanguage,
      () => this.settings.app.searchEngine,
      () => this.settings.app.clipboardNotifications,
      () => this.settings.app.enableTranslator,
      () => this.settings.app.translatorEngine,
      () => this.settings.app.translatorLanguage,
    );

    autorun(() => this.update());

    document.addEventListener('DOMContentLoaded', () => {
      this.findInPage = new FindInPage({
        inputFocusColor: '#CE9FFC',
        textColor: '#212121',
      });
    });

    // Add ability to go forward or back with mouse buttons (inside the recipe)
    window.addEventListener('mouseup', e => {
      if (e.button === 3) {
        e.preventDefault();
        e.stopPropagation();
        window.history.back();
      } else if (e.button === 4) {
        e.preventDefault();
        e.stopPropagation();
        window.history.forward();
      }
    });

    window.addEventListener('unload', () => this.destroy(), { once: true });
  }

  destroy() {
    this.automaticLanguageDetection.destroy();
  }

  loadRecipeModule(_event, config, recipe) {
    debug('loadRecipeModule');
    const modulePath = join(recipe.path, 'webview.js');
    debug('module path', modulePath);
    // Delete module from cache
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
    delete require.cache[require.resolve(modulePath)];
    try {
      this.recipe = new RecipeWebview(
        badgeHandler,
        dialogTitleHandler,
        notificationsHandler,
        sessionHandler,
      );
      if (existsSync(modulePath)) {
        require(modulePath)(this.recipe, { ...config, recipe });
        debug('Initialize Recipe', config, recipe);
      }

      this.settings.service = Object.assign(config, { recipe });

      // Make sure to update the WebView, otherwise the custom darkmode handler may not be used
      this.update();
    } catch (error) {
      console.error('Recipe initialization failed', error);
    }

    this.loadUserFiles(recipe, config);
  }

  async loadUserFiles(recipe, config) {
    const userJs = join(recipe.path, 'user.js');
    if (pathExistsSync(userJs)) {
      const loadUserJs = () => {
        const userJsModule = require(userJs);

        if (typeof userJsModule === 'function') {
          this.userscript = new Userscript(this.recipe, this, config);
          userJsModule(config, this.userscript);
        }
      };

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
          loadUserJs();
        });
      } else {
        loadUserJs();
      }
    }
  }

  openFindInPage() {
    this.findInPage?.openFindWindow();
  }

  update() {
    debug('enableSpellchecking', this.settings.app.enableSpellchecking);
    debug(
      'System spellcheckerLanguage',
      this.settings.app.spellcheckerLanguage,
    );
    debug(
      'Service spellcheckerLanguage',
      this.settings.service.spellcheckerLanguage,
    );
    debug('searchEngine', this.settings.app.searchEngine);
    debug('enableTranslator', this.settings.app.enableTranslator);
    debug('translatorEngine', this.settings.app.translatorEngine);
    debug('translatorLanguage', this.settings.app.translatorLanguage);

    if (this.userscript?.internal_setSettings) {
      this.userscript.internal_setSettings(this.settings);
    }

    if (this.settings.app.enableSpellchecking) {
      let { spellcheckerLanguage } = this;
      debug(`Setting spellchecker language to ${spellcheckerLanguage}`);
      if (spellcheckerLanguage.includes('automatic')) {
        this.automaticLanguageDetection.enable();
        debug(
          'Found `automatic` locale, falling back to user locale until detected',
          this.settings.app.locale,
        );
        spellcheckerLanguage = this.settings.app.locale;
      } else {
        this.automaticLanguageDetection.disable();
      }
      switchDict(spellcheckerLanguage, this.settings.service.id);
    } else {
      debug('Disable spellchecker');
      this.automaticLanguageDetection.disable();
    }
  }

  updateAppSettings(_event, data) {
    this.settings.app = Object.assign(this.settings.app, data);
  }

  updateServiceSettings(_event, data) {
    this.settings.service = Object.assign(this.settings.service, data);
  }

  serviceIdEcho(event) {
    debug('Received a service echo ping');
    event.sender.send('service-id', this.settings.service.id);
  }

  toggleToTalk() {
    this.recipe?.toggleToTalkFunc?.();
  }
}

/* eslint-disable no-new */
new RecipeController();
