import { outputJsonSync, pathExistsSync, readJsonSync } from 'fs-extra';
import { isEqual, isPlainObject } from 'lodash';
import { makeObservable, observable, runInAction, toJS } from 'mobx';
import { userDataPath } from '../environment-remote';
import {
  ECA_APP_SETTING_KEYS,
  hasLegacyEcaKeys,
  hydrateEcaAppSettings,
  persistEcaAppSettings,
} from './ecaSettings';

const debug = require('../preload-safe-debug')('Ferdium:Settings');

export default class Settings {
  type: string = '';

  defaultState: object;

  @observable store: object = {};

  constructor(type: string, defaultState = {}) {
    makeObservable(this);

    this.type = type;
    this.store = defaultState;
    this.defaultState = defaultState;

    if (pathExistsSync(this.settingsFile)) {
      this._hydrate();
    } else {
      this._writeFile();
    }
  }

  set(settings: object): void {
    const nextSettings = this._merge(settings);
    if (isEqual(this.store, nextSettings)) {
      return;
    }

    this._writeFile(nextSettings);
    runInAction(() => {
      this.store = nextSettings;
    });
  }

  get all(): object {
    return this.store;
  }

  get allSerialized(): object {
    return toJS(this.store);
  }

  get(key: string | number): any {
    return this.store[key];
  }

  _merge(settings: object): object {
    return { ...this.defaultState, ...this.store, ...settings };
  }

  _hydrate(): void {
    const raw = readJsonSync(this.settingsFile);
    const normalized =
      this.type === 'app' && isPlainObject(raw)
        ? hydrateEcaAppSettings(raw)
        : raw;
    this.store = this._merge(normalized);
    if (
      this.type === 'app' &&
      isPlainObject(raw) &&
      hasLegacyEcaKeys(raw, ECA_APP_SETTING_KEYS)
    ) {
      this._writeFile(this.store);
    }
    debug('Hydrate store', this.type, this.allSerialized);
  }

  _writeFile(settings: object = this.store): void {
    const output =
      this.type === 'app' && isPlainObject(settings)
        ? persistEcaAppSettings(settings as Record<string, unknown>)
        : settings;
    outputJsonSync(this.settingsFile, output, {
      spaces: 2,
    });
    debug('Write settings file', this.type, toJS(output));
  }

  get settingsFile(): string {
    return userDataPath(
      'config',
      `${this.type === 'app' ? 'settings' : this.type}.json`,
    );
  }
}
