import ms from 'ms';

import type ServicesStoreClass from '../../src/stores/ServicesStore';

function mockCreateDebugLogger() {
  return jest.fn();
}

function mockFilterServicesByActiveWorkspace<T>(services: T): T {
  return services;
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

jest.mock('../../src/features/workspaces', () => ({
  workspaceStore: {
    filterServicesByActiveWorkspace: mockFilterServicesByActiveWorkspace,
  },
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
        canHibernate: true,
        lastUsed: Date.now() - idleThresholdMs - 1000,
        lastHibernated: null,
        isHibernationRequested: false,
        retryFailedLoad: jest.fn(),
      };
      const store = buildMaintenanceStore(service);

      store._serviceMaintenance();

      expect(service.isHibernationRequested).toBe(true);
    });

    it('does not hibernate when lastUsed is still within the threshold', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        isActive: false,
        isMediaPlaying: false,
        canHibernate: true,
        lastUsed: Date.now() - 60_000,
        lastHibernated: null,
        isHibernationRequested: false,
        retryFailedLoad: jest.fn(),
      };
      const store = buildMaintenanceStore(service);

      store._serviceMaintenance();

      expect(service.isHibernationRequested).toBe(false);
    });

    it('does not hibernate the active service even when idle', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        isActive: true,
        isMediaPlaying: false,
        canHibernate: true,
        lastUsed: Date.now() - idleThresholdMs - 1000,
        lastHibernated: null,
        isHibernationRequested: false,
        retryFailedLoad: jest.fn(),
      };
      const store = buildMaintenanceStore(service);

      store._serviceMaintenance();

      expect(service.isHibernationRequested).toBe(false);
    });

    it('leaves an already hibernated service requested without auto wake', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        isActive: false,
        isMediaPlaying: false,
        canHibernate: true,
        lastUsed: Date.now() - idleThresholdMs - 1000,
        lastHibernated: Date.now() - idleThresholdMs,
        isHibernationRequested: true,
        retryFailedLoad: jest.fn(),
      };
      const store = buildMaintenanceStore(service);

      store._serviceMaintenance();

      expect(service.isHibernationRequested).toBe(true);
    });
  });

  describe('_hibernate', () => {
    it('does not set hibernation when media is playing', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        canHibernate: false,
        isHibernationRequested: false,
        lastHibernated: null,
      };
      const store = Object.create(
        ServicesStore.prototype,
      ) as ServicesStoreClass;
      store.one = jest.fn().mockReturnValue(service);

      store._hibernate({ serviceId: 'svc-1' });

      expect(service.isHibernationRequested).toBe(false);
    });
  });

  describe('hidden window suspend and resume', () => {
    const idleThresholdMs = ms('300s');

    it('hibernates recent services on suspend and wakes them on resume', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        canHibernate: true,
        lastUsed: Date.now() - 60_000,
        isHibernationRequested: false,
        lastHibernated: null,
      };
      const store = buildHiddenWindowStore([service]);

      store._suspendForHiddenWindow();

      expect(service.isHibernationRequested).toBe(true);
      expect(hiddenWindowResumeIds(store)).toEqual(['svc-1']);

      store._resumeAfterShown();

      expect(service.isHibernationRequested).toBe(false);
      expect(hiddenWindowResumeIds(store)).toEqual([]);
    });

    it('does not wake services that were already past the idle threshold', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        canHibernate: true,
        lastUsed: Date.now() - idleThresholdMs - 1000,
        isHibernationRequested: false,
        lastHibernated: null,
      };
      const store = buildHiddenWindowStore([service]);

      store._suspendForHiddenWindow();
      store._resumeAfterShown();

      expect(service.isHibernationRequested).toBe(true);
    });

    it('does not hibernate services that are playing media', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        canHibernate: false,
        lastUsed: Date.now() - 60_000,
        isHibernationRequested: false,
        lastHibernated: null,
      };
      const store = buildHiddenWindowStore([service]);

      store._suspendForHiddenWindow();

      expect(service.isHibernationRequested).toBe(false);
      expect(hiddenWindowResumeIds(store)).toEqual(['svc-1']);
    });

    it('keeps the resume list when suspend runs twice without resume', () => {
      const service = {
        id: 'svc-1',
        name: 'Test',
        canHibernate: true,
        lastUsed: Date.now() - 60_000,
        isHibernationRequested: false,
        lastHibernated: null,
      };
      const store = buildHiddenWindowStore([service]);

      store._suspendForHiddenWindow();
      store._suspendForHiddenWindow();

      expect(hiddenWindowResumeIds(store)).toEqual(['svc-1']);

      store._resumeAfterShown();

      expect(service.isHibernationRequested).toBe(false);
    });
  });

  describe('_awake', () => {
    it('clears hibernation and updates lastUsed', () => {
      const before = Date.now();
      const service = {
        id: 'svc-1',
        name: 'Test',
        isHibernationRequested: true,
        lastHibernated: before - 60_000,
        lastUsed: before - 120_000,
      };
      const store = Object.create(
        ServicesStore.prototype,
      ) as ServicesStoreClass;
      store.one = jest.fn().mockReturnValue(service);

      store._awake({ serviceId: 'svc-1' });

      expect(service.isHibernationRequested).toBe(false);
      expect(service.lastHibernated).toBeNull();
      expect(service.lastUsed).toBeGreaterThanOrEqual(before);
    });
  });
});
