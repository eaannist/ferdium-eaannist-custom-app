import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { copy, outputJson, readJson } from 'fs-extra';
import sqlite3 from 'sqlite3';
import { LOCAL_SERVER } from '../src/config';
import {
  hydrateEcaAppSettings,
  hydrateEcaServiceSettings,
  mergeImportedAppSettings,
  persistEcaAppSettings,
  persistEcaServiceSettings,
  readEcaValue,
} from '../src/electron/ecaSettings';
import {
  applyProfileImport,
  migrateStoredServiceSettings,
} from '../src/electron/profileImport';

const serviceId = '11111111-1111-4111-8111-111111111111';

const openDatabase = (filePath: string): Promise<sqlite3.Database> =>
  new Promise((resolve, reject) => {
    const database = new sqlite3.Database(filePath, error => {
      if (error) {
        reject(error);
        return;
      }
      resolve(database);
    });
  });

const run = (
  database: sqlite3.Database,
  sql: string,
  params: unknown[] = [],
): Promise<void> =>
  new Promise((resolve, reject) => {
    database.run(sql, params, error => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });

const get = <T>(database: sqlite3.Database, sql: string): Promise<T> =>
  new Promise((resolve, reject) => {
    database.get(sql, (error, row) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(row as T);
    });
  });

const close = (database: sqlite3.Database): Promise<void> =>
  new Promise((resolve, reject) => {
    database.close(error => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });

describe('eca setting keys', () => {
  it('stores custom service keys with an eca- prefix and keeps upstream keys', () => {
    const stored = persistEcaServiceSettings({
      isEnabled: true,
      iconHue: 40,
      iconSaturation: 80,
      groupId: 'group-1',
      sleepModeEnabled: false,
    });

    expect(stored).toEqual({
      isEnabled: true,
      'eca-iconHue': 40,
      'eca-iconSaturation': 80,
      'eca-groupId': 'group-1',
      'eca-sleepModeEnabled': false,
    });
    expect(hydrateEcaServiceSettings(stored)).toMatchObject({
      isEnabled: true,
      iconHue: 40,
      groupId: 'group-1',
      sleepModeEnabled: false,
    });
    expect(readEcaValue(stored, 'iconHue')).toBe(40);
  });

  it('prefers a new unprefixed value over the stored eca- key', () => {
    const stored = persistEcaServiceSettings({
      'eca-iconHue': 10,
      iconHue: 90,
    });

    expect(stored['eca-iconHue']).toBe(90);
    expect(stored).not.toHaveProperty('iconHue');
  });

  it('imports app settings, prefixes custom keys, and keeps the local server', () => {
    const imported = mergeImportedAppSettings(
      { darkMode: false, serviceGroups: [], server: LOCAL_SERVER },
      {
        darkMode: true,
        server: 'https://api.ferdium.org',
        idleUnloadSeconds: '120',
        serviceGroups: [
          {
            id: 'group-1',
            name: 'Work',
            color: '#00897b',
            collapsed: false,
            order: 0,
          },
        ],
        accentColor: '#ff00ff',
      },
      false,
    );

    expect(imported.server).toBe(LOCAL_SERVER);
    expect(imported.darkMode).toBe(true);
    expect(imported.idleUnloadSeconds).toBe('120');
    expect(imported.serviceGroups).toEqual([
      expect.objectContaining({ id: 'group-1', name: 'Work' }),
    ]);
    expect(imported).not.toHaveProperty('accentColor');

    const file = persistEcaAppSettings(imported);
    expect(file['eca-idleUnloadSeconds']).toBe('120');
    expect(file['eca-serviceGroups']).toEqual(imported.serviceGroups);
    expect(file).not.toHaveProperty('idleUnloadSeconds');
    expect(file).not.toHaveProperty('serviceGroups');
    expect(hydrateEcaAppSettings(file).serviceGroups).toEqual(
      imported.serviceGroups,
    );
  });

  it('merges groups by id and lets the imported group win', () => {
    const imported = mergeImportedAppSettings(
      {
        serviceGroups: [
          {
            id: 'keep',
            name: 'Keep',
            color: '#000',
            collapsed: false,
            order: 1,
          },
          {
            id: 'shared',
            name: 'Old',
            color: '#111',
            collapsed: false,
            order: 0,
          },
        ],
      },
      {
        serviceGroups: [
          {
            id: 'shared',
            name: 'New',
            color: '#222',
            collapsed: true,
            order: 0,
          },
          {
            id: 'added',
            name: 'Added',
            color: '#333',
            collapsed: false,
            order: 2,
          },
        ],
      },
      true,
    );

    expect(imported.serviceGroups).toEqual([
      expect.objectContaining({ id: 'keep', name: 'Keep' }),
      expect.objectContaining({ id: 'shared', name: 'New', collapsed: true }),
      expect.objectContaining({ id: 'added', name: 'Added' }),
    ]);
  });

  it('copies settings.json and prefixes service keys while importing a profile', async () => {
    const root = await mkdtemp(join(tmpdir(), 'ferdium-eca-import-'));
    const source = join(root, 'source');
    const target = join(root, 'target');
    const template = join(
      __dirname,
      '../src/internal-server/database/template.sqlite',
    );

    try {
      await copy(template, join(source, 'server.sqlite'));
      const database = await openDatabase(join(source, 'server.sqlite'));
      await run(
        database,
        'INSERT INTO services (serviceId, name, recipeId, settings) VALUES (?, ?, ?, ?)',
        [
          serviceId,
          'Telegram',
          'telegram',
          JSON.stringify({
            isEnabled: true,
            iconHue: 40,
            iconSaturation: 70,
            groupId: 'group-1',
          }),
        ],
      );
      await close(database);
      await outputJson(join(source, 'config', 'settings.json'), {
        server: 'https://api.ferdium.org',
        darkMode: true,
        serviceGroups: [
          {
            id: 'group-1',
            name: 'Chat',
            color: '#00897b',
            collapsed: false,
            order: 0,
          },
        ],
      });

      await applyProfileImport(source, target, {
        serviceIds: [serviceId],
        includeSessions: false,
        merge: false,
      });

      const settings = await readJson(join(target, 'config', 'settings.json'));
      expect(settings.server).toBe(LOCAL_SERVER);
      expect(settings.darkMode).toBe(true);
      expect(settings['eca-serviceGroups']).toEqual([
        expect.objectContaining({ id: 'group-1', name: 'Chat' }),
      ]);
      expect(settings).not.toHaveProperty('serviceGroups');

      const imported = await openDatabase(join(target, 'server.sqlite'));
      const row = await get<{ settings: string }>(
        imported,
        'SELECT settings FROM services',
      );
      await close(imported);
      expect(JSON.parse(row.settings)).toMatchObject({
        isEnabled: true,
        'eca-iconHue': 40,
        'eca-iconSaturation': 70,
        'eca-groupId': 'group-1',
      });
      expect(JSON.parse(row.settings)).not.toHaveProperty('iconHue');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('rewrites legacy service keys already stored in sqlite', async () => {
    const root = await mkdtemp(join(tmpdir(), 'ferdium-eca-migrate-'));
    const databasePath = join(root, 'server.sqlite');
    const template = join(
      __dirname,
      '../src/internal-server/database/template.sqlite',
    );

    try {
      await copy(template, databasePath);
      const database = await openDatabase(databasePath);
      await run(
        database,
        'INSERT INTO services (serviceId, name, recipeId, settings) VALUES (?, ?, ?, ?)',
        [
          serviceId,
          'Telegram',
          'telegram',
          JSON.stringify({ iconHue: 15, isMuted: true }),
        ],
      );
      await close(database);

      await migrateStoredServiceSettings(databasePath);

      const migrated = await openDatabase(databasePath);
      const row = await get<{ settings: string }>(
        migrated,
        'SELECT settings FROM services',
      );
      await close(migrated);
      expect(JSON.parse(row.settings)).toEqual({
        isMuted: true,
        'eca-iconHue': 15,
      });

      await migrateStoredServiceSettings(databasePath);
      const again = await openDatabase(databasePath);
      const second = await get<{ settings: string }>(
        again,
        'SELECT settings FROM services',
      );
      await close(again);
      expect(JSON.parse(second.settings)).toEqual({
        isMuted: true,
        'eca-iconHue': 15,
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
