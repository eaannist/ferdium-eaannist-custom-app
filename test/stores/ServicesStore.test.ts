import ms from 'ms';

import type ServicesStoreClass from '../../src/stores/ServicesStore';

function mockCreateDebugLogger() {
  return jest.fn();
}

jest.mock('electron', () => ({
  ipcRenderer: {
    invoke: jest.fn(),
    on: jest.fn(),
    send: jest.fn(),
  },
  shell: {
    openExternal: jest.fn(),
  },
}));

jest.mock('../../src/environment-remote', () => ({
  ferdiumVersion: 'test-version',
  userDataRecipesPath: (...segments: string[]) => segments.join('/'),
}));

jest.mock('../../src/preload-safe-debug', () => mockCreateDebugLogger);

const ServicesStore = jest.requireActual<
  typeof import('../../src/stores/ServicesStore')
>('../../src/stores/ServicesStore').default;

function buildStoreWithActiveService(active: unknown) {
  const store = Object.create(ServicesStore.prototype) as ServicesStoreClass;
  Object.defineProperty(store, 'active', { value: active });
  store._focusActiveService = jest.fn();
  return store;
}

function buildMaintenanceStore(service: Record<string, unknown>) {
  const store = Object.create(ServicesStore.prototype) as ServicesStoreClass;
  Object.defineProperty(store, 'enabled', { value: [service] });
  store.one = jest.fn().mockReturnValue(service);
  store.stores = {
    settings: {
      all: {
        app: {
          idleUnloadSeconds: 300,
        },
      },
    },
    app: {
      isOnline: true,
    },
  } as unknown as ServicesStoreClass['stores'];
  return store;
}

function buildHiddenWindowStore(services: Record<string, unknown>[]) {
  const store = Object.create(ServicesStore.prototype) as ServicesStoreClass;
  Object.defineProperty(store, 'enabled', { value: services });
  store.one = jest.fn((id: string) =>
    services.find(service => service.id === id),
  ) as unknown as ServicesStoreClass['one'];
  store.stores = {
    settings: {
      all: {
        app: {
          idleUnloadSeconds: 300,
        },
      },
    },
  } as unknown as ServicesStoreClass['stores'];
  return store;
}

function hiddenWindowResumeIds(store: ServicesStoreClass): string[] {
  return (store as unknown as { hiddenWindowResumeServiceIds: string[] })
    .hiddenWindowResumeServiceIds;
}

function buildNotificationPollStore(
  services: Record<string, unknown>[],
  notificationPollEnabled = true,
) {
  const store = Object.create(ServicesStore.prototype) as ServicesStoreClass &
    Record<string, unknown>;
  (
    store as unknown as { notificationPollTurnServiceId: string | null }
  ).notificationPollTurnServiceId = null;
  (
    store as unknown as { notificationPollRoundRobinIndex: number }
  ).notificationPollRoundRobinIndex = 0;
  Object.defineProperty(store, 'enabled', {
    configurable: true,
    get: () => services,
  });
  store.one = jest.fn((id: string) =>
    services.find(service => service.id === id),
  ) as unknown as ServicesStoreClass['one'];
  store.stores = {
    settings: {
      all: {
        app: {
          notificationPollEnabled,
          notificationPollGraceSeconds: 20,
          idleUnloadSeconds: 300,
        },
      },
      app: {},
    },
    app: { isOnline: true },
    router: { push: jest.fn() },
    todos: { settings: { isFeatureEnabledByUser: false } },
  } as unknown as ServicesStoreClass['stores'];
  store.lastUsedServices = [];
  Object.defineProperty(store, 'all', {
    configurable: true,
    get: () => services,
  });
  Object.defineProperty(store, 'isTodosServiceActive', {
    configurable: true,
    get: () => false,
  });
  return store;
}

function notificationPollTurnId(store: ServicesStoreClass): string | null {
  return (store as unknown as { notificationPollTurnServiceId: string | null })
    .notificationPollTurnServiceId;
}

function sleepingService(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    id: 'svc-1',
    name: 'Test',
    isEnabled: true,
    isNotificationEnabled: true,
    isSleepRequested: true,
    canSleep: true,
    isActive: false,
    lastUsed: Date.now(),
    lastSlept: Date.now(),
    retryFailedLoad: jest.fn(),
    timer: null,
    get isSleeping() {
      return (
        (this as { isSleepRequested: boolean }).isSleepRequested &&
        (this as { canSleep: boolean }).canSleep
      );
    },
    ...overrides,
  };
}

describe('ServicesStore', () => {
  it('clears UserAgent webview reference when detaching a service', () => {
    const store = Object.create(ServicesStore.prototype) as ServicesStoreClass;
    const userAgentModel = {
      setWebviewReference: jest.fn(),
    };
    const service = {
      isAttached: true,
      userAgentModel,
      webview: { id: 'webview' },
    };

    store._detachService({ service });

    expect(userAgentModel.setWebviewReference).toHaveBeenCalledWith(null);
    expect(service.webview).toBeNull();
    expect(service.isAttached).toBe(false);
  });

  describe('_focusServiceReaction', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('waits for the new service to be rendered before focusing it', () => {
      const store = buildStoreWithActiveService({ id: 'service' });

      store._focusServiceReaction();

      expect(store._focusActiveService).not.toHaveBeenCalled();

      jest.runAllTimers();

      expect(store._focusActiveService).toHaveBeenCalledTimes(1);
    });

    it('does not focus anything when no service is active', () => {
      const store = buildStoreWithActiveService(null);

      store._focusServiceReaction();
      jest.runAllTimers();

      expect(store._focusActiveService).not.toHaveBeenCalled();
    });
  });

  describe('_serviceMaintenance idle unload', () => {
    const idleThresholdMs = ms('300s');

    it('requests hibernation when inactive and idle past the threshold', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        isActive: false,
        isMediaPlaying: false,
        canSleep: true,
        lastUsed: Date.now() - idleThresholdMs - 1000,
        lastSlept: null,
        isSleepRequested: false,
        retryFailedLoad: jest.fn(),
      };
      const store = buildMaintenanceStore(service);

      store._serviceMaintenance();

      expect(service.isSleepRequested).toBe(true);
    });

    it('does not hibernate when lastUsed is still within the threshold', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        isActive: false,
        isMediaPlaying: false,
        canSleep: true,
        lastUsed: Date.now() - 60_000,
        lastSlept: null,
        isSleepRequested: false,
        retryFailedLoad: jest.fn(),
      };
      const store = buildMaintenanceStore(service);

      store._serviceMaintenance();

      expect(service.isSleepRequested).toBe(false);
    });

    it('does not hibernate the active service even when idle', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        isActive: true,
        isMediaPlaying: false,
        canSleep: true,
        lastUsed: Date.now() - idleThresholdMs - 1000,
        lastSlept: null,
        isSleepRequested: false,
        retryFailedLoad: jest.fn(),
      };
      const store = buildMaintenanceStore(service);

      store._serviceMaintenance();

      expect(service.isSleepRequested).toBe(false);
    });

    it('does not hibernate the service opened by the notification poll', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        isActive: false,
        isMediaPlaying: false,
        canSleep: true,
        lastUsed: Date.now() - idleThresholdMs - 1000,
        lastSlept: null,
        isSleepRequested: false,
        retryFailedLoad: jest.fn(),
      };
      const store = buildMaintenanceStore(service);
      (
        store as unknown as { notificationPollTurnServiceId: string | null }
      ).notificationPollTurnServiceId = 'svc-1';

      store._serviceMaintenance();

      expect(service.isSleepRequested).toBe(false);
    });

    it('does not sleep a service that has sleep mode disabled', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        isActive: false,
        isMediaPlaying: false,
        canSleep: true,
        sleepModeEnabled: false,
        lastUsed: Date.now() - idleThresholdMs - 1000,
        lastSlept: null,
        isSleepRequested: false,
        retryFailedLoad: jest.fn(),
      };
      const store = buildMaintenanceStore(service);

      store._serviceMaintenance();

      expect(service.isSleepRequested).toBe(false);
    });

    it('wakes a service whose sleep mode was turned off', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        isActive: false,
        isMediaPlaying: false,
        canSleep: true,
        sleepModeEnabled: false,
        lastUsed: Date.now() - idleThresholdMs - 1000,
        lastSlept: Date.now(),
        isSleepRequested: true,
        isSleepReading: false,
        retryFailedLoad: jest.fn(),
      };
      const store = buildMaintenanceStore(service);

      store._serviceMaintenance();

      expect(service.isSleepRequested).toBe(false);
    });

    it('leaves an already sleeping service requested without auto wake', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        isActive: false,
        isMediaPlaying: false,
        canSleep: true,
        lastUsed: Date.now() - idleThresholdMs - 1000,
        lastSlept: Date.now() - idleThresholdMs,
        isSleepRequested: true,
        retryFailedLoad: jest.fn(),
      };
      const store = buildMaintenanceStore(service);

      store._serviceMaintenance();

      expect(service.isSleepRequested).toBe(true);
    });
  });

  describe('_sleep', () => {
    it('does not set hibernation when media is playing', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        canSleep: false,
        isSleepRequested: false,
        lastSlept: null,
      };
      const store = Object.create(
        ServicesStore.prototype,
      ) as ServicesStoreClass;
      store.one = jest.fn().mockReturnValue(service);

      store._sleep({ serviceId: 'svc-1' });

      expect(service.isSleepRequested).toBe(false);
    });
  });

  describe('hidden window suspend and resume', () => {
    const idleThresholdMs = ms('300s');

    it('hibernates recent services on suspend and wakes them on resume', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        canSleep: true,
        lastUsed: Date.now() - 60_000,
        isSleepRequested: false,
        lastSlept: null,
      };
      const store = buildHiddenWindowStore([service]);

      store._suspendForHiddenWindow();

      expect(service.isSleepRequested).toBe(true);
      expect(hiddenWindowResumeIds(store)).toEqual(['svc-1']);

      store._resumeAfterShown();

      expect(service.isSleepRequested).toBe(false);
      expect(hiddenWindowResumeIds(store)).toEqual([]);
    });

    it('does not wake services that were already past the idle threshold', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        canSleep: true,
        lastUsed: Date.now() - idleThresholdMs - 1000,
        isSleepRequested: false,
        lastSlept: null,
      };
      const store = buildHiddenWindowStore([service]);

      store._suspendForHiddenWindow();
      store._resumeAfterShown();

      expect(service.isSleepRequested).toBe(true);
    });

    it('does not hibernate services that are playing media', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        canSleep: false,
        lastUsed: Date.now() - 60_000,
        isSleepRequested: false,
        lastSlept: null,
      };
      const store = buildHiddenWindowStore([service]);

      store._suspendForHiddenWindow();

      expect(service.isSleepRequested).toBe(false);
      expect(hiddenWindowResumeIds(store)).toEqual(['svc-1']);
    });

    it('keeps the resume list when suspend runs twice without resume', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        canSleep: true,
        lastUsed: Date.now() - 60_000,
        isSleepRequested: false,
        lastSlept: null,
      };
      const store = buildHiddenWindowStore([service]);

      store._suspendForHiddenWindow();
      store._suspendForHiddenWindow();

      expect(hiddenWindowResumeIds(store)).toEqual(['svc-1']);

      store._resumeAfterShown();

      expect(service.isSleepRequested).toBe(false);
    });
  });

  describe('notification poll rotation', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('does not start when notificationPollEnabled is false', () => {
      const service = sleepingService();
      const store = buildNotificationPollStore([service], false);

      store._maybeStartNotificationPoll();

      expect(notificationPollTurnId(store)).toBeNull();
      expect(service.isSleepRequested).toBe(true);
    });

    it('wakes a hibernated service and hibernates again after grace', () => {
      const service = sleepingService();
      const store = buildNotificationPollStore([service]);

      store._maybeStartNotificationPoll();

      expect(notificationPollTurnId(store)).toBe('svc-1');
      expect(service.isSleepRequested).toBe(false);

      const maybeStartSpy = jest
        .spyOn(store, '_maybeStartNotificationPoll')
        .mockImplementation(() => {});

      store._onNotificationPollDidStopLoading('svc-1');
      jest.advanceTimersByTime(ms('20s'));
      expect(notificationPollTurnId(store)).toBeNull();
      expect(service.isSleepRequested).toBe(true);
      expect(maybeStartSpy).toHaveBeenCalled();
      maybeStartSpy.mockRestore();
    });

    it('ignores mounted services that are not hibernating', () => {
      const mounted = {
        ...sleepingService({
          id: 'svc-mounted',
          isSleepRequested: false,
        }),
        isSleeping: false,
      };
      const hibernated = sleepingService({ id: 'svc-2' });
      const store = buildNotificationPollStore([mounted, hibernated]);

      store._maybeStartNotificationPoll();

      expect(notificationPollTurnId(store)).toBe('svc-2');
    });

    it('cancels the turn when the user activates that service', () => {
      const service = sleepingService({ isActive: false });
      const store = buildNotificationPollStore([service]);

      store._maybeStartNotificationPoll();
      store._onNotificationPollDidStopLoading('svc-1');

      store._setActive({ serviceId: 'svc-1' });

      expect(notificationPollTurnId(store)).toBeNull();
      expect(service.isSleepRequested).toBe(false);
      jest.advanceTimersByTime(ms('20s'));
      expect(service.isSleepRequested).toBe(false);
    });

    it('does not restart grace when the page stops loading again', () => {
      const service = sleepingService();
      const store = buildNotificationPollStore([service]);

      store._maybeStartNotificationPoll();
      const maybeStartSpy = jest
        .spyOn(store, '_maybeStartNotificationPoll')
        .mockImplementation(() => {});

      store._onNotificationPollDidStopLoading('svc-1');
      jest.advanceTimersByTime(ms('10s'));
      store._onNotificationPollDidStopLoading('svc-1');
      jest.advanceTimersByTime(ms('10s'));

      expect(service.isSleepRequested).toBe(true);
      expect(notificationPollTurnId(store)).toBeNull();
      maybeStartSpy.mockRestore();
    });

    it('moves to the next sleeping service when the page never finishes loading', () => {
      const first = sleepingService({ id: 'svc-1' });
      const second = sleepingService({ id: 'svc-2' });
      const store = buildNotificationPollStore([first, second]);

      store._maybeStartNotificationPoll();
      jest.advanceTimersByTime(ms('60s'));

      expect(first.isSleepRequested).toBe(true);
      expect(notificationPollTurnId(store)).toBe('svc-2');
      expect(second.isSleepRequested).toBe(false);
    });

    it('keeps the badge count after the service goes back to sleep', () => {
      const service = sleepingService({
        isSleepRequested: false,
        unreadDirectMessageCount: 0,
        unreadIndirectMessageCount: 0,
      });
      const store = buildNotificationPollStore([service]);

      store._setUnreadMessageCount({
        serviceId: 'svc-1',
        count: { direct: 3, indirect: 1 },
      });
      service.isSleepRequested = true;
      store._setUnreadMessageCount({
        serviceId: 'svc-1',
        count: { direct: 0, indirect: 0 },
      });

      expect(service.unreadDirectMessageCount).toBe(3);
      expect(service.unreadIndirectMessageCount).toBe(1);
    });

    it('returns the service being read to sleep when another service is opened', () => {
      const reading = sleepingService({ id: 'svc-1', isActive: false });
      const opened = sleepingService({ id: 'svc-2' });
      const store = buildNotificationPollStore([reading, opened]);

      store._maybeStartNotificationPoll();
      expect(notificationPollTurnId(store)).toBe('svc-1');

      store._setActive({ serviceId: 'svc-2' });

      expect(opened.isActive).toBe(true);
      expect(opened.isSleepRequested).toBe(false);
      expect(reading.isActive).toBe(false);
      expect(notificationPollTurnId(store)).toBe('svc-1');
      expect(reading.isSleepReading).toBe(true);
    });

    it('ends the turn when notifications arrive, before the maximum wait', () => {
      const service = sleepingService();
      const store = buildNotificationPollStore([service]);

      store._maybeStartNotificationPoll();
      const maybeStartSpy = jest
        .spyOn(store, '_maybeStartNotificationPoll')
        .mockImplementation(() => {});
      store._onNotificationPollDidStopLoading('svc-1');
      store._advanceNotificationPollIfReady('svc-1');

      expect(service.isSleepRequested).toBe(true);
      expect(notificationPollTurnId(store)).toBeNull();
      expect(maybeStartSpy).toHaveBeenCalled();
      jest.advanceTimersByTime(ms('20s'));
      expect(service.isSleepRequested).toBe(true);
      maybeStartSpy.mockRestore();
    });

    it('does not refresh lastUsed while reading notifications', () => {
      const lastUsed = Date.now() - 120_000;
      const service = sleepingService({ lastUsed });
      const store = buildNotificationPollStore([service]);

      store._maybeStartNotificationPoll();

      expect(service.lastUsed).toBe(lastUsed);
      expect(service.isSleepRequested).toBe(false);
    });

    it('clears the active turn on cancel', () => {
      const service = sleepingService();
      const store = buildNotificationPollStore([service]);

      store._maybeStartNotificationPoll();
      store._cancelNotificationPollTurn();

      expect(notificationPollTurnId(store)).toBeNull();
    });
  });

  describe('_wake', () => {
    it('clears hibernation and updates lastUsed', () => {
      const before = Date.now();
      const service = {
        id: 'svc-1',
        name: 'Test',
        isSleepRequested: true,
        lastSlept: before - 60_000,
        lastUsed: before - 120_000,
      };
      const store = Object.create(
        ServicesStore.prototype,
      ) as ServicesStoreClass;
      store.one = jest.fn().mockReturnValue(service);

      store._wake({ serviceId: 'svc-1', recordUse: true });

      expect(service.isSleepRequested).toBe(false);
      expect(service.lastSlept).toBeNull();
      expect(service.lastUsed).toBeGreaterThanOrEqual(before);
    });
  });
});
