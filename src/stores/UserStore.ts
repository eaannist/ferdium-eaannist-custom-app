import { ipcRenderer } from 'electron';
import jwt from 'jsonwebtoken';
import {
  action,
  computed,
  makeObservable,
  observable,
  reaction,
  runInAction,
  when,
} from 'mobx';
import localStorage from 'mobx-localstorage';
import moment from 'moment';

import type { Stores } from '../@types/stores.types';
import type { Actions } from '../actions/lib/actions';
import type { ApiInterface } from '../api';
import { LOCAL_SERVER, TODOS_PARTITION_ID } from '../config';
import CachedRequest from './lib/CachedRequest';
import Request from './lib/Request';
import TypedStore from './lib/TypedStore';

const debug = require('../preload-safe-debug')('Ferdium:UserStore');

export default class UserStore extends TypedStore {
  LOCAL_PROFILE_ROUTE: string = '/setup/local-profile';

  @observable loginRequest: Request = new Request(this.api.user, 'login');

  @observable getUserInfoRequest: CachedRequest = new CachedRequest(
    this.api.user,
    'getInfo',
  );

  @observable requestNewTokenRequest: CachedRequest = new CachedRequest(
    this.api.user,
    'requestNewToken',
  );

  @observable updateUserInfoRequest: Request = new Request(
    this.api.user,
    'updateInfo',
  );

  @observable id: string | null | undefined;

  @observable authToken: string | null =
    localStorage.getItem('authToken') || null;

  private localResumeAttempted = false;

  @observable localProfileChecked: boolean = false;

  @observable localProfileReady: boolean = false;

  @observable localSessionReady: boolean = false;

  @observable canImportFromFerdium: boolean = false;

  @observable userData: object = {};

  constructor(stores: Stores, api: ApiInterface, actions: Actions) {
    super(stores, api, actions);

    makeObservable(this);

    this.actions.user.login.listen(this._login.bind(this));
    this.actions.user.update.listen(this._update.bind(this));
    this.actions.user.resetStatus.listen(this._resetStatus.bind(this));

    this.registerReactions([
      this._requireAuthenticatedUser.bind(this),
      this._getUserData.bind(this),
    ]);
  }

  setup(): void {
    this._migrateUserLocale();

    ipcRenderer
      .invoke('local-profile:get-state')
      .then((state: { hasProfile: boolean; canImportFromFerdium: boolean }) => {
        runInAction(() => {
          this.localProfileChecked = true;
          this.localProfileReady = state.hasProfile;
          this.canImportFromFerdium = state.canImportFromFerdium;
        });
      })
      .catch(error => {
        debug('Unable to read local profile state', error);
        runInAction(() => {
          this.localProfileChecked = true;
        });
      });

    reaction(
      () =>
        this.stores.settings.loaded &&
        this.localProfileReady &&
        this.stores.settings.all.app.server === LOCAL_SERVER,
      shouldResume => {
        if (!shouldResume || this.localResumeAttempted) {
          return;
        }

        this.localResumeAttempted = true;
        this._resumeLocalProfile().catch(() => {});
      },
      { fireImmediately: true },
    );
  }

  async _resumeLocalProfile(): Promise<void> {
    try {
      await when(() => Boolean(this.stores.requests.localServerToken), {
        timeout: 10_000,
      });
      const authToken = await this.loginRequest.execute(
        'ferdium@localhost',
        'local',
      ).promise;
      runInAction(() => {
        this._setUserData(authToken);
        this.localSessionReady = true;
      });
      this._migrateUserLocale().catch(() => {});
      this.stores.router.push('/');
    } catch (error) {
      debug('Unable to resume the local profile', error);
      this.localResumeAttempted = false;
    }
  }

  @computed get isLoggedIn(): boolean {
    return Boolean(localStorage.getItem('authToken'));
  }

  @computed get isTokenExpired(): boolean {
    if (!this.authToken) return false;
    const parsedToken = this._parseToken(this.authToken);

    return (
      parsedToken !== false &&
      this.authToken !== null &&
      moment(parsedToken.tokenExpiry).isBefore(moment())
    );
  }

  @computed get data() {
    if (!this.localSessionReady || !this.isLoggedIn) return {};

    const newTokenNeeded = this._shouldRequestNewToken(this.authToken);
    if (newTokenNeeded) {
      this._requestNewToken();
    }

    return this.getUserInfoRequest.execute().result || {};
  }

  @action async _login({ email, password }): Promise<void> {
    const authToken = await this.loginRequest.execute(email, password).promise;
    this._setUserData(authToken);

    this.stores.router.push('/');
  }

  @action async _update({ userData }): Promise<void> {
    if (!this.isLoggedIn) return;

    const response = await this.updateUserInfoRequest.execute(userData).promise;

    this.getUserInfoRequest.patch(() => response.data);
    this.actionStatus = response.status || [];
  }

  @action _resetStatus(): void {
    this.actionStatus = [];
  }

  @action _logout(): void {
    this.localSessionReady = false;
    localStorage.removeItem('authToken');
    window.localStorage.removeItem('authToken');

    this.getUserInfoRequest.invalidate().reset();
    this.authToken = null;

    this.stores.services.allServicesRequest.invalidate().reset();

    if (this.stores.todos.isTodosEnabled) {
      ipcRenderer.send('clear-storage-data', { sessionId: TODOS_PARTITION_ID });
    }

    this.localResumeAttempted = false;
    if (this.localProfileReady) {
      this._resumeLocalProfile().catch(() => {});
    }
  }

  _requireAuthenticatedUser = (): void => {
    const { router } = this.stores;
    const currentRoute = window.location.hash;

    if (!this.localProfileChecked) {
      return;
    }

    if (!this.localProfileReady) {
      if (!currentRoute.includes(this.LOCAL_PROFILE_ROUTE)) {
        router.push(this.LOCAL_PROFILE_ROUTE);
      }
      return;
    }

    if (currentRoute.includes(this.LOCAL_PROFILE_ROUTE)) {
      router.push('/');
    }

    if (this.isTokenExpired) {
      this._logout();
    }
  };

  async _getUserData(): Promise<void> {
    if (this.localSessionReady && this.isLoggedIn) {
      let data;
      try {
        data = await this.getUserInfoRequest.execute().promise;
      } catch {
        return;
      }

      this.actions.settings.update({
        type: 'app',
        data: {
          beta: data.beta,
          locale: data.locale,
        },
      });
    }
  }

  _shouldRequestNewToken(authToken): boolean {
    try {
      const decoded = jwt.decode(authToken);
      if (!decoded) {
        throw new Error('Invalid token');
      }

      if (decoded.uid) {
        return true;
      }

      return false;
    } catch {
      return true;
    }
  }

  _requestNewToken(): void {
    const data = this.requestNewTokenRequest.execute().result;
    if (data) {
      this.authToken = data.token;
      localStorage.setItem('authToken', data.token);
    }
  }

  _parseToken(authToken) {
    try {
      const decoded = jwt.decode(authToken);

      return {
        id: decoded.userId,
        tokenExpiry: moment.unix(decoded.exp).toISOString(),
        authToken,
      };
    } catch {
      this._logout();
      return false;
    }
  }

  _setUserData(authToken: any): void {
    const data = this._parseToken(authToken);
    if (data !== false && data.authToken) {
      localStorage.setItem('authToken', data.authToken);

      this.authToken = data.authToken;
      this.id = data.id;
    } else {
      this.authToken = null;
      this.id = null;
    }
  }

  getAuthURL(url: string): string {
    const parsedUrl = new URL(url);
    const params = new URLSearchParams(parsedUrl.search.slice(1));

    params.append('authToken', this.authToken!);

    return `${parsedUrl.origin}${parsedUrl.pathname}?${params.toString()}`;
  }

  async _migrateUserLocale(): Promise<void> {
    if (!this.localSessionReady) {
      return;
    }
    try {
      await this.getUserInfoRequest.promise;
    } catch {
      return;
    }

    if (!this.data.locale) {
      debug('Migrate "locale" to user data');
      this.actions.user.update({
        userData: {
          locale: this.stores.app.locale,
        },
      });
    }
  }
}
