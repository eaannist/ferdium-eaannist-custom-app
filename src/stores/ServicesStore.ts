import { join } from 'node:path';
import { ipcRenderer, shell } from 'electron';
import { ensureFileSync, pathExistsSync, writeFileSync } from 'fs-extra';
import { debounce, remove } from 'lodash';
import { action, computed, makeObservable, observable, reaction } from 'mobx';
import ms from 'ms';
import { defineMessages } from 'react-intl';

import type { Stores } from '../@types/stores.types';
import type { Actions } from '../actions/lib/actions';
import type { ApiInterface } from '../api';
import { DEFAULT_SERVICE_SETTINGS } from '../config';
import { ferdiumVersion } from '../environment-remote';
import { writeTextToClipboard } from '../helpers/clipboard-helpers';
import { formatServiceNotificationTitle } from '../helpers/notificationTitle';
import {
  getDevRecipeDirectory,
  getRecipeDirectory,
} from '../helpers/recipe-helpers';
import matchRoute from '../helpers/routing-helpers';
import { isInTimeframe } from '../helpers/schedule-helpers';
import { SPELLCHECKER_LOCALES } from '../i18n/languages';
import { cleanseJSObject } from '../jsUtils';
import type { UnreadServices } from '../lib/dbus/Ferdium';
import type Service from '../models/Service';
import CachedRequest from './lib/CachedRequest';
import Request from './lib/Request';
import TypedStore from './lib/TypedStore';

const debug = require('../preload-safe-debug')('Ferdium:ServiceStore');

// A sleeping service that never finishes loading must not hold the turn.
const NOTIFICATION_POLL_LOAD_TIMEOUT_MS = ms('60s');

// Cold-starting a service renderer is the CPU spike. A burst of services that
// become due together must not start the next renderer in the same tick.
export const NOTIFICATION_POLL_GAP_MS = 15_000;

const DEFAULT_NOTIFICATION_POLL_INTERVAL_MS = ms('120s');

const messages = defineMessages({
  sleepPollNewMessages: {
    id: 'services.sleepPoll.newMessages',
    defaultMessage: '{count} new messages',
  },
});

export default class ServicesStore extends TypedStore {
  @observable allServicesRequest: CachedRequest = new CachedRequest(
    this.api.services,
    'all',
  );

  @observable createServiceRequest: Request = new Request(
    this.api.services,
    'create',
  );

  @observable updateServiceRequest: Request = new Request(
    this.api.services,
    'update',
  );

  @observable reorderServicesRequest: Request = new Request(
    this.api.services,
    'reorder',
  );

  @observable deleteServiceRequest: Request = new Request(
    this.api.services,
    'delete',
  );

  @observable clearCacheRequest: Request = new Request(
    this.api.services,
    'clearCache',
  );

  @observable filterNeedle: string | null = null;

  // Array of service IDs that have recently been used
  // [0] => Most recent, [n] => Least recent
  // No service ID should be in the list multiple times, not all service IDs have to be in the list
  @observable lastUsedServices: string[] = [];

  private toggleToTalkCallback = () => this.active?.toggleToTalk();

  private serviceHostHiddenCallback = () => this._suspendForHiddenWindow();

  private serviceHostShownCallback = () => this._resumeAfterShown();

  private hiddenWindowSuspended = false;

  private hiddenWindowResumeServiceIds: string[] = [];

  private notificationPollTurnServiceId: string | null = null;

  private notificationPollGraceTimeout: ReturnType<typeof setTimeout> | null =
    null;

  private notificationPollLoadTimeout: ReturnType<typeof setTimeout> | null =
    null;

  private notificationPollGapTimeout: ReturnType<typeof setTimeout> | null =
    null;

  private notificationPollGapUntil = 0;

  private notificationPollQueue: string[] = [];

  private notificationPollPageReady = false;

  // Unread count when this read started. A higher count at the end is a
  // message the site never turned into a system notification.
  private notificationPollBaselineDirect = 0;

  private notificationPollSiteNotified = false;

  constructor(stores: Stores, api: ApiInterface, actions: Actions) {
    super(stores, api, actions);

    makeObservable(this);

    // Register action handlers
    this.actions.service.setActive.listen(this._setActive.bind(this));
    this.actions.service.blurActive.listen(this._blurActive.bind(this));
    this.actions.service.setActiveNext.listen(this._setActiveNext.bind(this));
    this.actions.service.setActivePrev.listen(this._setActivePrev.bind(this));
    this.actions.service.showAddServiceInterface.listen(
      this._showAddServiceInterface.bind(this),
    );
    this.actions.service.createService.listen(this._createService.bind(this));
    this.actions.service.createFromLegacyService.listen(
      this._createFromLegacyService.bind(this),
    );
    this.actions.service.updateService.listen(this._updateService.bind(this));
    this.actions.service.deleteService.listen(this._deleteService.bind(this));
    this.actions.service.openRecipeFile.listen(this._openRecipeFile.bind(this));
    this.actions.service.clearCache.listen(this._clearCache.bind(this));
    this.actions.service.setWebviewReference.listen(
      this._setWebviewReference.bind(this),
    );
    this.actions.service.detachService.listen(this._detachService.bind(this));
    this.actions.service.focusService.listen(this._focusService.bind(this));
    this.actions.service.focusActiveService.listen(
      this._focusActiveService.bind(this),
    );
    this.actions.service.toggleService.listen(this._toggleService.bind(this));
    this.actions.service.handleIPCMessage.listen(
      this._handleIPCMessage.bind(this),
    );
    this.actions.service.sendIPCMessage.listen(this._sendIPCMessage.bind(this));
    this.actions.service.sendIPCMessageToAllServices.listen(
      this._sendIPCMessageToAllServices.bind(this),
    );
    this.actions.service.setUnreadMessageCount.listen(
      this._setUnreadMessageCount.bind(this),
    );
    this.actions.service.setDialogTitle.listen(this._setDialogTitle.bind(this));
    this.actions.service.openWindow.listen(this._openWindow.bind(this));
    this.actions.service.filter.listen(this._filter.bind(this));
    this.actions.service.resetFilter.listen(this._resetFilter.bind(this));
    this.actions.service.resetStatus.listen(this._resetStatus.bind(this));
    this.actions.service.reload.listen(this._reload.bind(this));
    this.actions.service.reloadActive.listen(this._reloadActive.bind(this));
    this.actions.service.reloadAll.listen(this._reloadAll.bind(this));
    this.actions.service.reloadUpdatedServices.listen(
      this._reloadUpdatedServices.bind(this),
    );
    this.actions.service.reorder.listen(this._reorder.bind(this));
    this.actions.service.toggleNotifications.listen(
      this._toggleNotifications.bind(this),
    );
    this.actions.service.toggleAudio.listen(this._toggleAudio.bind(this));
    this.actions.service.openDevTools.listen(this._openDevTools.bind(this));
    this.actions.service.openDevToolsForActiveService.listen(
      this._openDevToolsForActiveService.bind(this),
    );
    this.actions.service.resetLastPollTimer.listen(
      this._resetLastPollTimer.bind(this),
    );
    this.actions.service.shareSettingsWithServiceProcess.listen(
      this._shareSettingsWithServiceProcess.bind(this),
    );

    this.registerReactions([
      this._focusServiceReaction.bind(this),
      this._updateWindowTitleReaction.bind(this),
      this._getUnreadMessageCountReaction.bind(this),
      this._mapActiveServiceToServiceModelReaction.bind(this),
      this._saveActiveService.bind(this),
      this._logoutReaction.bind(this),
      this._handleMuteSettings.bind(this),
      this._checkForActiveService.bind(this),
    ]);

    // Just bind this
    this._initializeServiceRecipeInWebview.bind(this);
  }

  setup() {
    // Single key reactions for the sake of your CPU
    reaction(
      () => this.stores.settings.app.enableSpellchecking,
      () => {
        this._shareSettingsWithServiceProcess();
      },
    );

    reaction(
      () => this.stores.settings.app.enableTranslator,
      () => {
        this._shareSettingsWithServiceProcess();
      },
    );

    reaction(
      () => this.stores.settings.app.spellcheckerLanguage,
      () => {
        this._shareSettingsWithServiceProcess();
      },
    );

    reaction(
      () => this.stores.settings.app.darkMode,
      () => {
        this._shareSettingsWithServiceProcess();
      },
    );

    reaction(
      () => this.stores.settings.app.adaptableDarkMode,
      () => {
        this._shareSettingsWithServiceProcess();
      },
    );

    reaction(
      () => this.stores.settings.app.searchEngine,
      () => {
        this._shareSettingsWithServiceProcess();
      },
    );

    reaction(
      () => this.stores.settings.app.translatorEngine,
      () => {
        this._shareSettingsWithServiceProcess();
      },
    );

    reaction(
      () => this.stores.settings.app.translatorLanguage,
      () => {
        this._shareSettingsWithServiceProcess();
      },
    );

    reaction(
      () => this.stores.settings.app.clipboardNotifications,
      () => {
        this._shareSettingsWithServiceProcess();
      },
    );

    reaction(
      () => this.stores.settings.all.app.notificationPollEnabled,
      enabled => {
        if (enabled) {
          this._maybeStartNotificationPoll();
        } else {
          this._stopNotificationPoll();
        }
      },
    );
  }

  initialize() {
    super.initialize();

    ipcRenderer.on('toggle-to-talk', this.toggleToTalkCallback);
    ipcRenderer.on('service-host-hidden', this.serviceHostHiddenCallback);
    ipcRenderer.on('service-host-shown', this.serviceHostShownCallback);

    this.serviceMaintenanceTick();
    setTimeout(() => this._maybeStartNotificationPoll(), 0);
  }

  teardown() {
    super.teardown();

    this._stopNotificationPoll();

    ipcRenderer.off('toggle-to-talk', this.toggleToTalkCallback);
    ipcRenderer.off('service-host-hidden', this.serviceHostHiddenCallback);
    ipcRenderer.off('service-host-shown', this.serviceHostShownCallback);

    this.serviceMaintenanceTick.cancel();
  }

  _serviceMaintenanceTicker() {
    this._serviceMaintenance();
    this.serviceMaintenanceTick();
    debug('Service maintenance tick');
  }

  serviceMaintenanceTick = debounce(this._serviceMaintenanceTicker, ms('10s'));

  /**
   * Run various maintenance tasks on services
   */
  _serviceMaintenance() {
    const idleMs = ms(`${this.stores.settings.all.app.idleUnloadSeconds}s`);

    for (const service of this.enabled) {
      if (service.sleepModeEnabled === false) {
        if (service.isSleepRequested) {
          this._wake({ serviceId: service.id });
        }
      } else if (
        service.id !== this.notificationPollTurnServiceId &&
        !service.isActive &&
        !service.isSleepRequested &&
        Date.now() - service.lastUsed > idleMs
      ) {
        this._sleep({ serviceId: service.id });
      }

      service.retryFailedLoad(this.stores.app.isOnline);

      if (
        service.lastPoll &&
        service.lastPoll - service.lastPollAnswer > ms('1m')
      ) {
        // If service did not reply for more than 1m try to reload.
        if (service.isActive) {
          debug(`Service lost connection: ${service.name} (${service.id}).`);
          service.lostRecipeConnection = true;
        } else if (
          this.stores.app.isOnline &&
          service.lostRecipeReloadAttempt < 3
        ) {
          debug(
            `Reloading service: ${service.name} (${service.id}). Attempt: ${service.lostRecipeReloadAttempt}`,
          );
          // service.webview.reload();
          service.lostRecipeReloadAttempt += 1;

          service.lostRecipeConnection = false;
        }
      } else {
        service.lostRecipeConnection = false;
        service.lostRecipeReloadAttempt = 0;
      }
    }

    this._maybeStartNotificationPoll();
  }

  // Computed props
  @computed get all(): Service[] {
    if (this.stores.user.localSessionReady && this.stores.user.isLoggedIn) {
      const services = this.allServicesRequest.execute().result;
      if (services) {
        return observable(
          [...services]
            .slice()
            .sort((a, b) => a.order - b.order)
            .map((s, index) => {
              // eslint-disable-next-line no-param-reassign
              s.index = index;
              return s;
            }),
        );
      }
    }
    return [];
  }

  @computed get enabled(): Service[] {
    return this.all.filter(service => service.isEnabled);
  }

  @computed get allDisplayed(): Service[] {
    return this.stores.settings.app.showDisabledServices
      ? this.all
      : this.enabled;
  }

  // This is just used to avoid unnecessary rerendering of resource-heavy webviews
  @computed get allDisplayedUnordered() {
    if (!this.stores.user.localSessionReady) {
      return [];
    }

    const { showDisabledServices } = this.stores.settings.app;
    const services = this.allServicesRequest.execute().result || [];

    return showDisabledServices
      ? services
      : services.filter(service => service.isEnabled);
  }

  @computed get filtered() {
    if (this.filterNeedle !== null) {
      return this.all.filter(service =>
        service.name.toLowerCase().includes(this.filterNeedle!.toLowerCase()),
      );
    }

    // Return all if there is no filterNeedle present
    return this.all;
  }

  @computed get active() {
    return this.all.find(service => service.isActive);
  }

  @computed get activeSettings() {
    const match = matchRoute(
      '/settings/services/edit/:id',
      this.stores.router.location.pathname,
    );
    if (match) {
      const activeService = this.one(match.id);
      if (activeService) {
        return activeService;
      }

      debug('Service not available');
    }

    return null;
  }

  @computed get isTodosServiceAdded() {
    return (
      this.allDisplayed.find(
        service => service.isTodosService && service.isEnabled,
      ) ?? false
    );
  }

  @computed get isTodosServiceActive() {
    return this.active?.isTodosService;
  }

  // TODO: This can actually return undefined as well
  one(id: string): Service {
    return this.all.find(service => service.id === id)!;
  }

  async _showAddServiceInterface({ recipeId }) {
    this.stores.router.push(`/settings/services/add/${recipeId}`);
  }

  // Actions
  async _createService({
    recipeId,
    serviceData,
    redirect = true,
    skipCleanup = false,
  }) {
    if (!this.stores.recipes.isInstalled(recipeId)) {
      debug(`Recipe "${recipeId}" is not installed, installing recipe`);
      await this.stores.recipes._install({ recipeId });
      debug(`Recipe "${recipeId}" installed`);
    }

    // set default values for serviceData
    // eslint-disable-next-line no-param-reassign
    serviceData = {
      isEnabled: DEFAULT_SERVICE_SETTINGS.isEnabled,
      isNotificationEnabled: DEFAULT_SERVICE_SETTINGS.isNotificationEnabled,
      isBadgeEnabled: DEFAULT_SERVICE_SETTINGS.isBadgeEnabled,
      isMediaBadgeEnabled: DEFAULT_SERVICE_SETTINGS.isMediaBadgeEnabled,
      trapLinkClicks: DEFAULT_SERVICE_SETTINGS.trapLinkClicks,
      useFavicon: DEFAULT_SERVICE_SETTINGS.useFavicon,
      isMuted: DEFAULT_SERVICE_SETTINGS.isMuted,
      customIcon: DEFAULT_SERVICE_SETTINGS.customIcon,
      isProgressbarEnabled: DEFAULT_SERVICE_SETTINGS.isProgressbarEnabled,
      iconHue: DEFAULT_SERVICE_SETTINGS.iconHue,
      iconSaturation: DEFAULT_SERVICE_SETTINGS.iconSaturation,
      iconTint: DEFAULT_SERVICE_SETTINGS.iconTint,
      sleepModeEnabled: DEFAULT_SERVICE_SETTINGS.sleepModeEnabled,
      groupId: DEFAULT_SERVICE_SETTINGS.groupId,
      spellcheckerLanguage:
        SPELLCHECKER_LOCALES[this.stores.settings.app.spellcheckerLanguage],
      userAgentPref: '',
      ...serviceData,
    };

    const data = skipCleanup
      ? serviceData
      : this._cleanUpTeamIdAndCustomUrl(recipeId, serviceData);

    const response = await this.createServiceRequest.execute(recipeId, data)
      .promise;

    this.allServicesRequest.patch(result => {
      if (!result) return;
      result.push(response.data);
    });

    this.actions.settings.update({
      type: 'proxy',
      data: {
        [`${response.data.id}`]: data.proxy,
      },
    });

    this.actionStatus = response.status || [];

    if (redirect) {
      this.stores.router.push('/settings/recipes');
    }
  }

  @action async _createFromLegacyService({ data }) {
    const { id } = data.recipe;
    const serviceData: {
      name?: string;
      team?: string;
      customUrl?: string;
    } = {};

    if (data.name) {
      serviceData.name = data.name;
    }

    if (data.team) {
      if (data.customURL) {
        // TODO: Is this correct?
        serviceData.customUrl = data.team;
      } else {
        serviceData.team = data.team;
      }
    }

    this.actions.service.createService({
      recipeId: id,
      serviceData,
      redirect: false,
    });
  }

  @action async _updateService({ serviceId, serviceData, redirect = true }) {
    const service = this.one(serviceId);
    const data = this._cleanUpTeamIdAndCustomUrl(
      service.recipe.id,
      serviceData,
    );
    const request = this.updateServiceRequest.execute(serviceId, data);

    const newData = serviceData;
    if (serviceData.iconFile) {
      await request.promise;

      newData.iconUrl = request.result.data.iconUrl;
      newData.hasCustomUploadedIcon = true;
    }

    this.allServicesRequest.patch(result => {
      if (!result) return;

      // patch custom icon deletion
      if (data.customIcon === 'delete') {
        newData.iconUrl = '';
        newData.hasCustomUploadedIcon = false;
      }

      // patch custom icon url
      if (data.customIconUrl) {
        newData.iconUrl = data.customIconUrl;
      }

      Object.assign(
        result.find(c => c.id === serviceId),
        newData,
      );
    });

    if (service.sleepModeEnabled === false && service.isSleepRequested) {
      this._wake({ serviceId, recordUse: true });
    }

    await request.promise;
    this.actionStatus = request.result.status;

    if (service.isEnabled) {
      this._sendIPCMessage({
        serviceId,
        channel: 'service-settings-update',
        args: newData,
      });
    }

    this.actions.settings.update({
      type: 'proxy',
      data: {
        [`${serviceId}`]: data.proxy,
      },
    });

    if (redirect) {
      this.stores.router.push('/settings/services');
    }
  }

  @action async _deleteService({ serviceId, redirect }): Promise<void> {
    const request = this.deleteServiceRequest.execute(serviceId);

    if (redirect) {
      this.stores.router.push(redirect);
    }

    this.allServicesRequest.patch((result: Service[]) => {
      remove(result, (c: Service) => c.id === serviceId);
    });

    await request.promise;
    this.actionStatus = request.result.status;
  }

  @action async _openRecipeFile({ recipe, file }): Promise<void> {
    // Get directory for recipe
    const normalDirectory = getRecipeDirectory(recipe);
    const devDirectory = getDevRecipeDirectory(recipe);
    let directory: string;

    if (pathExistsSync(normalDirectory)) {
      directory = normalDirectory;
    } else if (pathExistsSync(devDirectory)) {
      directory = devDirectory;
    } else {
      // Recipe cannot be found on drive
      return;
    }

    // Create and open file
    const filePath = join(directory, file);
    if (file === 'user.js') {
      if (!pathExistsSync(filePath)) {
        writeFileSync(
          filePath,
          `module.exports = (config, Ferdium) => {
  // Write your scripts here
  console.log("Hello, World!", config);
};
`,
        );
      }
    } else {
      ensureFileSync(filePath);
    }
    shell.showItemInFolder(filePath);
  }

  @action async _clearCache({ serviceId }) {
    this.clearCacheRequest.reset();
    const request = this.clearCacheRequest.execute(serviceId);
    await request.promise;
  }

  @action _setIsActive(service: Service, state: boolean): void {
    // eslint-disable-next-line no-param-reassign
    service.isActive = state;
  }

  @action _setActive({ serviceId, keepActiveRoute = null }) {
    const turnId = this.notificationPollTurnServiceId;
    if (turnId) {
      this._cancelNotificationPollTurn();
      if (turnId !== serviceId) {
        this._sleep({ serviceId: turnId });
      }
      // The user's service is starting its own renderer. Wait before the next
      // queued check so the two cold starts do not land on the same tick.
      this._armNotificationPollGap();
    }

    if (!keepActiveRoute) this.stores.router.push('/');
    const service = this.one(serviceId);
    const wasActive = service.isActive;

    for (const s of this.all) {
      if (s.isActive) {
        s.lastUsed = Date.now();
        this._setIsActive(s, false);
      }
    }
    this._setIsActive(service, true);
    this._wake({ serviceId: service.id, recordUse: true });
    service.retryFailedLoad(this.stores.app.isOnline, true);

    if (
      this.isTodosServiceActive &&
      !this.stores.todos.settings.isFeatureEnabledByUser
    ) {
      this.actions.todos.toggleTodosFeatureVisibility();
    }

    // Update list of last used services
    this.lastUsedServices = this.lastUsedServices.filter(
      id => id !== serviceId,
    );
    this.lastUsedServices.unshift(serviceId);

    // A different active service is focused by _focusServiceReaction.
    // Clicking the current service still needs to restore keyboard focus.
    if (wasActive) this._focusActiveService();

    this._maybeStartNotificationPoll();
  }

  @action _blurActive() {
    const service = this.active;
    if (service) {
      this._setIsActive(service, false);
    } else {
      debug('No service is active');
    }
  }

  @action _setActiveNext() {
    const nextIndex = this._wrapIndex(
      this.allDisplayed.findIndex(service => service.isActive),
      1,
      this.allDisplayed.length,
    );

    this._setActive({ serviceId: this.allDisplayed[nextIndex].id });
  }

  @action _setActivePrev() {
    const prevIndex = this._wrapIndex(
      this.allDisplayed.findIndex(service => service.isActive),
      -1,
      this.allDisplayed.length,
    );

    this._setActive({ serviceId: this.allDisplayed[prevIndex].id });
  }

  @action _setUnreadMessageCount({ serviceId, count }) {
    const service = this.one(serviceId);

    // Teardown sends a trailing zero. Keep the count read while the page was open.
    if (service.isSleepRequested) {
      return;
    }

    service.unreadDirectMessageCount = count.direct;
    service.unreadIndirectMessageCount = count.indirect;
  }

  @action _setDialogTitle({ serviceId, dialogTitle }) {
    const service = this.one(serviceId);

    service.dialogTitle = dialogTitle;
  }

  @action _setWebviewReference({ serviceId, webview }) {
    const service = this.one(serviceId);
    if (service) {
      service.webview = webview;
      service.onMainFrameStopLoading = () => {
        this._onNotificationPollDidStopLoading(serviceId);
      };

      if (!service.isAttached) {
        debug('Webview is not attached, initializing');
        service.initializeWebViewEvents({
          handleIPCMessage: this.actions.service.handleIPCMessage,
          openWindow: this.actions.service.openWindow,
          stores: this.stores,
        });
        service.initializeWebViewListener();
      }
      service.isAttached = true;
    }
  }

  @action _detachService({ service }) {
    service.userAgentModel.setWebviewReference(null);
    // eslint-disable-next-line no-param-reassign
    service.onMainFrameStopLoading = null;
    // eslint-disable-next-line no-param-reassign
    service.webview = null;
    // eslint-disable-next-line no-param-reassign
    service.isAttached = false;
    // eslint-disable-next-line no-param-reassign
    service.pageTitle = '';
  }

  @action _focusService({ serviceId }) {
    const service = this.one(serviceId);

    if (service.webview) {
      service.webview.blur();
      service.webview.focus();
    }
  }

  @action _focusActiveService() {
    if (this.stores.user.isLoggedIn) {
      // TODO: add checks to not focus service when router path is /settings or /auth
      const service = this.active;
      if (service) {
        if (service.webview) {
          this._focusService({ serviceId: service.id });
        }
      } else {
        debug('No service is active');
      }
    } else {
      this.allServicesRequest.invalidate();
    }
  }

  @action _toggleService({ serviceId }) {
    const service = this.one(serviceId);

    service.isEnabled = !service.isEnabled;
  }

  @action _handleIPCMessage({ serviceId, channel, args }) {
    const service = this.one(serviceId);

    // eslint-disable-next-line default-case
    switch (channel) {
      case 'hello': {
        debug('Received hello event from', serviceId);

        this._initRecipePolling(service.id);
        this._initializeServiceRecipeInWebview(serviceId);
        this._shareSettingsWithServiceProcess();

        break;
      }
      case 'alive': {
        service.lastPollAnswer = Date.now();

        break;
      }
      case 'message-counts': {
        debug(`Received unread message info from '${serviceId}'`, args[0]);

        this.actions.service.setUnreadMessageCount({
          serviceId,
          count: {
            direct: args[0].direct,
            indirect: args[0].indirect,
          },
        });
        this._advanceNotificationPollIfReady(serviceId);

        break;
      }
      case 'active-dialog-title': {
        debug(`Received active dialog title from '${serviceId}'`, args[0]);

        this.actions.service.setDialogTitle({
          serviceId,
          dialogTitle: args[0],
        });

        break;
      }

      case 'load-available-displays': {
        debug('Received request for capture devices from', serviceId);
        ipcRenderer.send('load-available-displays', {
          serviceId,
          ...args[0],
        });
        break;
      }

      case 'notification': {
        if (serviceId === this.notificationPollTurnServiceId) {
          this.notificationPollSiteNotified = true;
        }

        const { notificationId, options } = args[0];

        const { isTwoFactorAutoCatcherEnabled, twoFactorAutoCatcherMatcher } =
          this.stores.settings.all.app;

        debug(
          'Settings for catch tokens',
          isTwoFactorAutoCatcherEnabled,
          twoFactorAutoCatcherMatcher,
        );

        if (isTwoFactorAutoCatcherEnabled) {
          /*
        parse the token digits from sms body, find "token" or "code" in options.body which reflect the sms content
        ---
        Token: 03624 / SMS-Code = PIN Token
        ---
        Prüfcode 010313 für Microsoft-Authentifizierung verwenden.
        ---
        483133 is your GitHub authentication code. @github.com #483133
        ---
        eBay: Ihr Sicherheitscode lautet 080090. \nEr läuft in 15 Minuten ab. Geben Sie den Code nicht an andere weiter.
        ---
        PayPal: Ihr Sicherheitscode lautet: 989605. Geben Sie diesen Code nicht weiter.
      */

          const rawBody = options.body;
          const { 0: token } = /\d{5,6}/.exec(options.body) || [];

          const wordsToCatch = twoFactorAutoCatcherMatcher
            .replaceAll(', ', ',')
            .split(',');

          debug('wordsToCatch', wordsToCatch);

          if (
            token &&
            wordsToCatch.some(a =>
              options.body.toLowerCase().includes(a.toLowerCase()),
            )
          ) {
            // with the extra "+ " it shows its copied to clipboard in the notification
            options.body = `+ ${rawBody}`;
            writeTextToClipboard(token).catch(console.error);
            debug('Token parsed and copied to clipboard');
          }
        }

        // Check if we are in scheduled Do-not-Disturb time
        const { scheduledDNDEnabled, scheduledDNDStart, scheduledDNDEnd } =
          this.stores.settings.all.app;

        if (
          scheduledDNDEnabled &&
          isInTimeframe(scheduledDNDStart, scheduledDNDEnd)
        ) {
          return;
        }

        if (service.isMuted || this.stores.settings.all.app.isAppMuted) {
          Object.assign(options, {
            silent: true,
          });
        }

        if (service.isNotificationEnabled) {
          const isPrivate =
            this.stores.settings.all.app.privateNotifications === true;
          const pageTitle =
            typeof args[0].title === 'string' ? args[0].title : '';

          if (isPrivate) {
            options.body = '';
          } else {
            options.body = typeof options.body === 'string' ? options.body : '';
          }

          delete options.icon;

          const title = formatServiceNotificationTitle(
            service.name,
            pageTitle,
            isPrivate,
          );

          this.actions.app.notify({
            notificationId,
            title,
            options,
            serviceId,
          });
        }

        this._advanceNotificationPollIfReady(serviceId);

        break;
      }
      case 'avatar': {
        const url = args[0];
        if (service.iconUrl !== url && !service.hasCustomUploadedIcon) {
          service.customIconUrl = url;

          this.actions.service.updateService({
            serviceId,
            serviceData: {
              customIconUrl: url,
            },
            redirect: false,
          });
        }

        break;
      }
      case 'new-window': {
        const url = args[0];

        this.actions.app.openExternalUrl({ url });

        break;
      }
      case 'set-service-spellchecker-language': {
        if (args) {
          this.actions.service.updateService({
            serviceId,
            serviceData: {
              spellcheckerLanguage: args[0] === 'reset' ? '' : args[0],
            },
            redirect: false,
          });
        } else {
          console.warn('Did not receive locale');
        }

        break;
      }
      case 'feature:todos': {
        Object.assign(args[0].data, { serviceId });
        this.actions.todos.handleHostMessage(args[0]);

        break;
      }
      // No default
    }
  }

  @action _sendIPCMessage({ serviceId, channel, args }) {
    const service = this.one(serviceId);

    // Make sure the args are clean, otherwise ElectronJS can't transmit them
    const cleanArgs = cleanseJSObject(args);

    if (service.webview) {
      service.webview.send(channel, cleanArgs);
    }
  }

  @action _sendIPCMessageToAllServices({ channel, args }) {
    for (const s of this.all) {
      this.actions.service.sendIPCMessage({
        serviceId: s.id,
        channel,
        args,
      });
    }
  }

  @action _openWindow({ event }) {
    if (event.url !== 'about:blank') {
      event.preventDefault();
      this.actions.app.openExternalUrl({ url: event.url });
    }
  }

  @action _filter({ needle }) {
    this.filterNeedle = needle;
  }

  @action _resetFilter() {
    this.filterNeedle = null;
  }

  @action _resetStatus() {
    this.actionStatus = [];
  }

  @action _reload({ serviceId }) {
    const service = this.one(serviceId);
    if (!service.isEnabled) return;

    service.resetMessageCount();
    service.lostRecipeConnection = false;

    if (service.isTodosService) {
      this.actions.todos.reload();
      return;
    }

    if (!service.webview) return;
    // eslint-disable-next-line consistent-return
    return service.webview.loadURL(service.url);
  }

  @action _reloadActive() {
    const service = this.active;
    if (service) {
      this._reload({
        serviceId: service.id,
      });
    } else {
      debug('No service is active');
    }
  }

  @action _reloadAll() {
    for (const s of this.enabled) {
      this._reload({
        serviceId: s.id,
      });
    }
  }

  @action _reloadUpdatedServices() {
    this._reloadAll();
    this.actions.ui.toggleServiceUpdatedInfoBar({ visible: false });
  }

  @action _reorder(params) {
    this._reorderService(params);
  }

  @action _reorderService({ oldIndex, newIndex }) {
    const { showDisabledServices } = this.stores.settings.all.app;
    const oldEnabledSortIndex = showDisabledServices
      ? oldIndex
      : this.all.indexOf(this.enabled[oldIndex]);
    const newEnabledSortIndex = showDisabledServices
      ? newIndex
      : this.all.indexOf(this.enabled[newIndex]);

    this.all.splice(
      newEnabledSortIndex,
      0,
      this.all.splice(oldEnabledSortIndex, 1)[0],
    );

    const services = {};
    // TODO: simplify this
    for (const [index] of this.all.entries()) {
      services[this.all[index].id] = index;
    }

    this.reorderServicesRequest.execute(services);
    this.allServicesRequest.patch((data: Service[]) => {
      for (const s of data) {
        s.order = services[s.id];
      }
    });
  }

  @action _toggleNotifications({ serviceId }) {
    const service = this.one(serviceId);

    this.actions.service.updateService({
      serviceId,
      serviceData: {
        isNotificationEnabled: !service.isNotificationEnabled,
      },
      redirect: false,
    });
  }

  @action _toggleAudio({ serviceId }) {
    const service = this.one(serviceId);

    this.actions.service.updateService({
      serviceId,
      serviceData: {
        isMuted: !service.isMuted,
      },
      redirect: false,
    });
  }

  @action _openDevTools({ serviceId }) {
    const service = this.one(serviceId);
    if (service.isTodosService) {
      this.actions.todos.openDevTools();
    } else if (service.webview) {
      service.webview.openDevTools();
    }
  }

  @action _openDevToolsForActiveService() {
    const service = this.active;

    if (service) {
      this._openDevTools({ serviceId: service.id });
    } else {
      debug('No service is active');
    }
  }

  @action _sleep({ serviceId }) {
    const service = this.one(serviceId);
    if (!service) {
      return;
    }

    service.isSleepReading = false;
    if (!service.canSleep || service.sleepModeEnabled === false) {
      return;
    }

    debug(`Sleep ${service.name}`);

    service.isSleepRequested = true;
    service.lastSlept = Date.now();
    // Services that fall asleep together share this timestamp, so they become
    // due together. The gap between turns is what spreads that burst.
    if (service.lastNotificationCheckAt == null) {
      service.lastNotificationCheckAt = Date.now();
    }
  }

  @action _suspendForHiddenWindow() {
    if (this.hiddenWindowSuspended) {
      return;
    }

    const interruptedTurn = this.notificationPollTurnServiceId !== null;
    this._cancelNotificationPollTurn();

    const threshold = ms(`${this.stores.settings.all.app.idleUnloadSeconds}s`);
    const now = Date.now();
    const resumeIds: string[] = [];

    for (const service of this.enabled) {
      if (service.sleepModeEnabled !== false) {
        if (!service.isSleepRequested && now - service.lastUsed <= threshold) {
          resumeIds.push(service.id);
        }
        this._sleep({ serviceId: service.id });
      }
    }

    this.hiddenWindowResumeServiceIds = resumeIds;
    this.hiddenWindowSuspended = true;
    if (interruptedTurn) {
      this._armNotificationPollGap();
    }
    this._maybeStartNotificationPoll();
  }

  @action _resumeAfterShown() {
    if (!this.hiddenWindowSuspended) {
      return;
    }

    for (const serviceId of this.hiddenWindowResumeServiceIds) {
      this._wake({ serviceId, recordUse: true });
    }

    this.hiddenWindowResumeServiceIds = [];
    this.hiddenWindowSuspended = false;
    this._maybeStartNotificationPoll();
  }

  _isNotificationPollEligible(service: Service): boolean {
    return (
      service.isEnabled && service.isNotificationEnabled && service.isSleeping
    );
  }

  _notificationPollIntervalMs(): number {
    const seconds = Number(
      this.stores.settings.all.app.notificationPollIntervalSeconds,
    );
    if (!Number.isFinite(seconds) || seconds <= 0) {
      return DEFAULT_NOTIFICATION_POLL_INTERVAL_MS;
    }
    return seconds * 1000;
  }

  _enqueueDueNotificationPolls() {
    const intervalMs = this._notificationPollIntervalMs();
    const now = Date.now();
    const stillWaiting: string[] = [];

    for (const serviceId of this.notificationPollQueue) {
      const service = this.one(serviceId);
      if (
        service &&
        service.id !== this.notificationPollTurnServiceId &&
        this._isNotificationPollEligible(service)
      ) {
        stillWaiting.push(serviceId);
      }
    }

    this.notificationPollQueue = stillWaiting;
    const queued = new Set(stillWaiting);

    for (const service of this.enabled) {
      if (
        this._isNotificationPollEligible(service) &&
        service.id !== this.notificationPollTurnServiceId &&
        !queued.has(service.id)
      ) {
        if (service.lastNotificationCheckAt == null) {
          service.lastNotificationCheckAt = now;
        } else if (now - service.lastNotificationCheckAt >= intervalMs) {
          this.notificationPollQueue.push(service.id);
          queued.add(service.id);
        }
      }
    }
  }

  _dequeueNotificationPollServiceId(): string | null {
    while (this.notificationPollQueue.length > 0) {
      const serviceId = this.notificationPollQueue.shift();
      if (!serviceId) {
        return null;
      }
      const service = this.one(serviceId);
      if (service && this._isNotificationPollEligible(service)) {
        return serviceId;
      }
    }

    return null;
  }

  _armNotificationPollGap() {
    this.notificationPollGapUntil = Date.now() + NOTIFICATION_POLL_GAP_MS;
  }

  _clearNotificationPollGapTimer() {
    if (this.notificationPollGapTimeout) {
      clearTimeout(this.notificationPollGapTimeout);
      this.notificationPollGapTimeout = null;
    }
  }

  _scheduleNotificationPoll(delayMs: number) {
    this._clearNotificationPollGapTimer();
    this.notificationPollGapTimeout = setTimeout(() => {
      this.notificationPollGapTimeout = null;
      this._maybeStartNotificationPoll();
    }, delayMs);
  }

  @action _maybeStartNotificationPoll() {
    if (!this.stores.settings.all.app.notificationPollEnabled) {
      return;
    }
    if (this.notificationPollTurnServiceId) {
      return;
    }

    const now = Date.now();
    if (now < this.notificationPollGapUntil) {
      this._scheduleNotificationPoll(this.notificationPollGapUntil - now);
      return;
    }

    this._clearNotificationPollGapTimer();
    this._enqueueDueNotificationPolls();

    const serviceId = this._dequeueNotificationPollServiceId();
    if (!serviceId) {
      return;
    }

    this.notificationPollPageReady = false;
    this.notificationPollTurnServiceId = serviceId;
    const service = this.one(serviceId);
    this.notificationPollBaselineDirect = service.unreadDirectMessageCount ?? 0;
    this.notificationPollSiteNotified = false;
    service.isSleepReading = true;
    this._wake({ serviceId });
    this._armNotificationPollLoadTimeout();
  }

  _armNotificationPollLoadTimeout() {
    if (this.notificationPollLoadTimeout) {
      clearTimeout(this.notificationPollLoadTimeout);
    }

    this.notificationPollLoadTimeout = setTimeout(() => {
      this.notificationPollLoadTimeout = null;
      this._endNotificationPollTurn();
    }, NOTIFICATION_POLL_LOAD_TIMEOUT_MS);
  }

  _clearNotificationPollTimers() {
    if (this.notificationPollGraceTimeout) {
      clearTimeout(this.notificationPollGraceTimeout);
      this.notificationPollGraceTimeout = null;
    }

    if (this.notificationPollLoadTimeout) {
      clearTimeout(this.notificationPollLoadTimeout);
      this.notificationPollLoadTimeout = null;
    }
  }

  @action _onNotificationPollDidStopLoading(serviceId: string) {
    if (serviceId !== this.notificationPollTurnServiceId) {
      return;
    }

    if (this.notificationPollGraceTimeout) {
      return;
    }

    if (this.notificationPollLoadTimeout) {
      clearTimeout(this.notificationPollLoadTimeout);
      this.notificationPollLoadTimeout = null;
    }

    this.notificationPollPageReady = true;

    const graceMs = ms(
      `${this.stores.settings.all.app.notificationPollGraceSeconds}s`,
    );
    this.notificationPollGraceTimeout = setTimeout(() => {
      this.notificationPollGraceTimeout = null;
      this._endNotificationPollTurn();
    }, graceMs);
  }

  @action _advanceNotificationPollIfReady(serviceId: string) {
    if (
      serviceId !== this.notificationPollTurnServiceId ||
      !this.notificationPollPageReady
    ) {
      return;
    }

    this._endNotificationPollTurn();
  }

  @action _cancelNotificationPollTurn() {
    this._clearNotificationPollTimers();

    const turnId = this.notificationPollTurnServiceId;
    if (turnId) {
      const service = this.one(turnId);
      if (service) {
        this._notifyUnreadFoundWhileReading(service);
        service.isSleepReading = false;
      }
      this._stopRecipePolling(turnId);
    }
    this.notificationPollTurnServiceId = null;
    this.notificationPollPageReady = false;
    this.notificationPollSiteNotified = false;
  }

  @action _stopNotificationPoll() {
    this.notificationPollQueue = [];
    this.notificationPollGapUntil = 0;
    this._clearNotificationPollGapTimer();
    this._cancelNotificationPollTurn();
  }

  @action _endNotificationPollTurn() {
    const turnId = this.notificationPollTurnServiceId;
    if (!turnId) {
      return;
    }

    this._clearNotificationPollTimers();

    const service = this.one(turnId);
    if (service) {
      this._notifyUnreadFoundWhileReading(service);
      service.lastNotificationCheckAt = Date.now();
    }

    this.notificationPollTurnServiceId = null;
    this.notificationPollPageReady = false;
    this.notificationPollSiteNotified = false;
    this._stopRecipePolling(turnId);
    this._sleep({ serviceId: turnId });
    this._armNotificationPollGap();
    this._maybeStartNotificationPoll();
  }

  _notifyUnreadFoundWhileReading(service: Service): void {
    if (this.notificationPollSiteNotified || !service.isNotificationEnabled) {
      return;
    }

    const current = service.unreadDirectMessageCount ?? 0;
    const added = current - this.notificationPollBaselineDirect;
    if (added <= 0) {
      return;
    }

    const appSettings = this.stores.settings.all.app;
    if (
      appSettings.scheduledDNDEnabled &&
      isInTimeframe(appSettings.scheduledDNDStart, appSettings.scheduledDNDEnd)
    ) {
      return;
    }

    const isPrivate = appSettings.privateNotifications === true;
    const options: { body: string; silent?: boolean } = {
      body: isPrivate ? '' : this._sleepPollNotificationBody(added),
    };

    if (service.isMuted || appSettings.isAppMuted) {
      options.silent = true;
    }

    this.actions.app.notify({
      notificationId: `sleep-poll-${service.id}-${Date.now()}`,
      title: service.name,
      options,
      serviceId: service.id,
    });
  }

  _sleepPollNotificationBody(count: number): string {
    const intl =
      typeof window === 'undefined' ? undefined : window['ferdium']?.intl;
    if (intl) {
      return intl.formatMessage(messages.sleepPollNewMessages, { count });
    }

    return `${count} new messages`;
  }

  _stopRecipePolling(serviceId: string) {
    const service = this.one(serviceId);
    if (service?.timer) {
      clearTimeout(service.timer);
      service.timer = null;
    }
  }

  @action _wake({
    serviceId,
    recordUse = false,
  }: {
    serviceId: string;
    recordUse?: boolean;
  }) {
    const service = this.one(serviceId);
    if (!service) {
      return;
    }

    debug(`Waking ${service.name} from sleep mode`);
    service.isSleepRequested = false;
    service.lastSlept = null;
    if (recordUse) {
      const now = Date.now();
      service.lastUsed = now;
      service.lastNotificationCheckAt = now;
    }
  }

  @action _resetLastPollTimer({ serviceId = null }) {
    debug(
      `Reset last poll timer for ${
        serviceId ? `service: "${serviceId}"` : 'all services'
      }`,
    );

    // eslint-disable-next-line unicorn/consistent-function-scoping
    const resetTimer = (service: Service) => {
      // eslint-disable-next-line no-param-reassign
      service.lastPollAnswer = Date.now();
      // eslint-disable-next-line no-param-reassign
      service.lastPoll = Date.now();
    };

    if (serviceId) {
      const service = this.one(serviceId);
      if (service) {
        resetTimer(service);
      }
    } else {
      for (const service of this.allDisplayed) resetTimer(service);
    }
  }

  // Reactions
  _focusServiceReaction() {
    if (this.active) {
      // The action is untracked: title/settings changes must not refocus a page.
      // Deferred so the new service's webview is visible when it takes focus.
      setTimeout(() => this._focusActiveService(), 0);
    }
  }

  _updateWindowTitleReaction() {
    const service = this.active;
    if (service) {
      document.title = `Ferdium - ${service.name}${
        service.dialogTitle ? ` - ${service.dialogTitle}` : ''
      }${service.pageTitle ? ` - ${service.pageTitle}` : ''}`;
    } else {
      debug('No service is active');
    }
  }

  _saveActiveService() {
    const service = this.active;
    if (service) {
      this.actions.settings.update({
        type: 'service',
        data: {
          activeService: service.id,
        },
      });
    } else {
      debug('No service is active');
    }
  }

  _mapActiveServiceToServiceModelReaction() {
    const { activeService } = this.stores.settings.all.service;
    if (this.allDisplayed.length > 0) {
      for (const service of this.allDisplayed) {
        this._setIsActive(
          service,
          activeService
            ? activeService === service.id
            : this.allDisplayed[0].id === service.id,
        );
      }
    }
  }

  _getUnreadMessageCountReaction() {
    const { showMessageBadgeWhenMuted } = this.stores.settings.all.app;
    const { showMessageBadgesEvenWhenMuted } = this.stores.ui;

    const unreadServices: UnreadServices = [];
    let unreadDirectMessageCount = 0;
    let unreadIndirectMessageCount = 0;

    if (showMessageBadgesEvenWhenMuted) {
      for (const s of this.allDisplayed) {
        if (s.isBadgeEnabled) {
          const direct =
            showMessageBadgeWhenMuted || s.isNotificationEnabled
              ? s.unreadDirectMessageCount
              : 0;
          const indirect =
            showMessageBadgeWhenMuted && s.isIndirectMessageBadgeEnabled
              ? s.unreadIndirectMessageCount
              : 0;
          unreadDirectMessageCount += direct;
          unreadIndirectMessageCount += indirect;
          if (direct > 0 || indirect > 0) {
            unreadServices.push([s.name, direct, indirect]);
          }
        }
      }
    }

    // We can't just block this earlier, otherwise the mobx reaction won't be aware of the vars to watch in some cases
    if (showMessageBadgesEvenWhenMuted) {
      this.actions.app.setBadge({
        unreadDirectMessageCount,
        unreadIndirectMessageCount,
      });
      ipcRenderer.send(
        'updateDBusUnread',
        unreadDirectMessageCount,
        unreadIndirectMessageCount,
        unreadServices,
      );
    }
  }

  _logoutReaction() {
    if (!this.stores.user.isLoggedIn) {
      this.actions.settings.remove({
        type: 'service',
        key: 'activeService',
      });
      this.allServicesRequest.invalidate().reset();
    }
  }

  _handleMuteSettings() {
    const { enabled } = this;
    const { isAppMuted } = this.stores.settings.app;

    for (const service of enabled) {
      const { isAttached } = service;
      const isMuted = isAppMuted || service.isMuted;

      if (isAttached && service.webview) {
        service.webview.audioMuted = isMuted;
      }
    }
  }

  _shareSettingsWithServiceProcess(): void {
    const settings = {
      ...this.stores.settings.app,
      isDarkThemeActive: this.stores.ui.isDarkThemeActive,
    };
    this.actions.service.sendIPCMessageToAllServices({
      channel: 'settings-update',
      args: settings,
    });
  }

  _cleanUpTeamIdAndCustomUrl(recipeId: string, data: Service): any {
    const serviceData = data;
    const recipe = this.stores.recipes.one(recipeId);

    if (!recipe) return;

    if (
      recipe.hasTeamId &&
      recipe.hasCustomUrl &&
      data.team &&
      data.customUrl
    ) {
      // @ts-expect-error The operand of a 'delete' operator must be optional.
      delete serviceData.team;
    }

    // eslint-disable-next-line consistent-return
    return serviceData;
  }

  _checkForActiveService() {
    if (
      !this.stores.router.location ||
      this.stores.router.location.pathname.includes('/setup/local-profile')
    ) {
      return;
    }

    if (
      this.allDisplayed.findIndex(service => service.isActive) === -1 &&
      this.allDisplayed.length > 0
    ) {
      debug('No active service found, setting active service to index 0');

      this._setActive({ serviceId: this.allDisplayed[0].id });
    }
  }

  // Helper
  _initializeServiceRecipeInWebview(serviceId: string) {
    const service = this.one(serviceId);

    if (service.webview) {
      // We need to completely clone the object, otherwise Electron won't be able to send the object via IPC
      const shareWithWebview = cleanseJSObject(service.shareWithWebview);

      debug('Initialize recipe', service.recipe.id, service.name);
      service.webview.send(
        'initialize-recipe',
        {
          ...shareWithWebview,
          franzVersion: ferdiumVersion,
        },
        service.recipe,
      );
    }
  }

  _initRecipePolling(serviceId: string) {
    const service = this.one(serviceId);

    const delay = ms('2s');

    if (service) {
      this._stopRecipePolling(serviceId);

      const loop = () => {
        if (!service.webview) return;

        service.webview.send('poll');

        service.timer = setTimeout(loop, delay);
        service.lastPoll = Date.now();
      };

      loop();
    }
  }

  _wrapIndex(index: number, delta: number, size: number) {
    return (((index + delta) % size) + size) % size;
  }
}
