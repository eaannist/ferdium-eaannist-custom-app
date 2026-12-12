import {
  DEFAULT_APP_SETTINGS,
  type IServiceGroup,
  LOCAL_SERVER,
} from '../config';

// Custom keys stay unprefixed in memory and on the API. Disk and sqlite use eca-.
export const ECA_APP_SETTING_KEYS = [
  'idleUnloadSeconds',
  'notificationPollEnabled',
  'notificationPollIntervalSeconds',
  'notificationPollGraceSeconds',
  'serviceGroups',
] as const;

export const ECA_SERVICE_SETTING_KEYS = [
  'sleepModeEnabled',
  'iconHue',
  'iconSaturation',
  'iconTint',
  'groupId',
] as const;

type JsonRecord = Record<string, unknown>;

export const ecaStorageKey = (key: string): string => `eca-${key}`;

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const sourceHasKey = (source: JsonRecord, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(source, key) ||
  Object.prototype.hasOwnProperty.call(source, ecaStorageKey(key));

export function readEcaValue(data: object, key: string): unknown {
  const record = data as JsonRecord;
  const prefixed = record[ecaStorageKey(key)];
  if (prefixed !== undefined) {
    return prefixed;
  }
  return record[key];
}

export function hydrateEcaKeys(
  record: JsonRecord,
  keys: readonly string[],
): JsonRecord {
  const prefixed = new Set(keys.map(key => ecaStorageKey(key)));
  const next: JsonRecord = {};
  for (const [name, value] of Object.entries(record)) {
    if (!prefixed.has(name)) {
      next[name] = value;
    }
  }
  for (const key of keys) {
    const storedKey = ecaStorageKey(key);
    if (Object.prototype.hasOwnProperty.call(record, storedKey)) {
      next[key] = record[storedKey];
    }
  }
  return next;
}

export function persistEcaKeys(
  record: JsonRecord,
  keys: readonly string[],
): JsonRecord {
  const plain = new Set<string>(keys);
  const prefixed = new Set(keys.map(key => ecaStorageKey(key)));
  const next: JsonRecord = {};
  for (const [name, value] of Object.entries(record)) {
    if (!plain.has(name) && !prefixed.has(name)) {
      next[name] = value;
    }
  }
  for (const key of keys) {
    const storedKey = ecaStorageKey(key);
    const value = Object.prototype.hasOwnProperty.call(record, key)
      ? record[key]
      : record[storedKey];
    if (value !== undefined) {
      next[storedKey] = value;
    }
  }
  return next;
}

export const hasLegacyEcaKeys = (
  record: JsonRecord,
  keys: readonly string[],
): boolean =>
  keys.some(key => Object.prototype.hasOwnProperty.call(record, key));

export const hydrateEcaAppSettings = (record: JsonRecord): JsonRecord =>
  hydrateEcaKeys(record, ECA_APP_SETTING_KEYS);

export const persistEcaAppSettings = (record: JsonRecord): JsonRecord =>
  persistEcaKeys(record, ECA_APP_SETTING_KEYS);

export const hydrateEcaServiceSettings = (value: unknown): JsonRecord =>
  isRecord(value) ? hydrateEcaKeys(value, ECA_SERVICE_SETTING_KEYS) : {};

export const persistEcaServiceSettings = (value: unknown): JsonRecord =>
  isRecord(value) ? persistEcaKeys(value, ECA_SERVICE_SETTING_KEYS) : {};

export function storedServiceSettings(value: unknown): string {
  if (typeof value === 'string') {
    try {
      return JSON.stringify(persistEcaServiceSettings(JSON.parse(value)));
    } catch {
      return value;
    }
  }
  if (!isRecord(value)) {
    return '{}';
  }
  return JSON.stringify(persistEcaServiceSettings(value));
}

function asGroups(value: unknown): IServiceGroup[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap(group => {
    if (!isRecord(group) || typeof group.id !== 'string') {
      return [];
    }
    return [{ ...(group as unknown as IServiceGroup) }];
  });
}

export function mergeServiceGroups(
  current: unknown,
  incoming: unknown,
): IServiceGroup[] {
  const base = asGroups(current);
  const indexById = new Map(base.map((group, index) => [group.id, index]));
  for (const group of asGroups(incoming)) {
    const index = indexById.get(group.id);
    if (index === undefined) {
      indexById.set(group.id, base.length);
      base.push(group);
    } else {
      base[index] = group;
    }
  }
  return base;
}

export function mergeImportedAppSettings(
  target: JsonRecord,
  source: JsonRecord | null,
  mergeGroups: boolean,
): JsonRecord {
  const next: JsonRecord = {
    ...target,
    server: LOCAL_SERVER,
    serviceGroups: mergeServiceGroups(target.serviceGroups, []),
  };
  if (!source) {
    return next;
  }

  const sourceValues = hydrateEcaKeys(source, ECA_APP_SETTING_KEYS);
  for (const key of Object.keys(DEFAULT_APP_SETTINGS)) {
    if (key !== 'server' && sourceHasKey(source, key)) {
      if (key === 'serviceGroups' && mergeGroups) {
        next.serviceGroups = mergeServiceGroups(
          target.serviceGroups,
          sourceValues.serviceGroups,
        );
      } else {
        next[key] = sourceValues[key];
      }
    }
  }
  return next;
}
