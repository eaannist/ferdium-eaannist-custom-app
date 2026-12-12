import { join } from 'node:path';
import {
  chmod,
  copy,
  ensureDir,
  outputJson,
  pathExists,
  readFile,
  readJson,
  readdir,
  remove,
  stat,
  writeFile,
} from 'fs-extra';
import sqlite3 from 'sqlite3';
import { DEFAULT_APP_SETTINGS, LOCAL_SERVER } from '../config';
import { isWindows } from '../environment';
import {
  ECA_SERVICE_SETTING_KEYS,
  hasLegacyEcaKeys,
  hydrateEcaAppSettings,
  mergeImportedAppSettings,
  persistEcaAppSettings,
  storedServiceSettings,
} from './ecaSettings';
import type {
  ImportableService,
  ProfileImportPlan,
} from './profileImportTypes';

export type {
  ImportableService,
  ProfileImportPlan,
} from './profileImportTypes';

const SERVICE_ID_PATTERN = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const PARTITION_DIR_PATTERN =
  /^(?:service|sandbox)-[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

interface ServiceRow {
  serviceId: string;
  name: string;
  recipeId: string;
  settings: string;
  created_at: string | null;
  updated_at: string | null;
}

interface RecipeRow {
  recipeId: string;
  name: string;
  data: string;
  created_at: string | null;
  updated_at: string | null;
}

interface WorkspaceRow {
  workspaceId: string;
  name: string;
  workspaceOrder: number | null;
  services: string;
  data: string;
  created_at: string | null;
  updated_at: string | null;
}

interface SqliteStatement {
  run: (
    sql: string,
    params: unknown[],
    callback: (error: Error | null) => void,
  ) => void;
  all: (
    sql: string,
    params: unknown[],
    callback: (error: Error | null, rows: unknown[]) => void,
  ) => void;
  close: (callback: (error: Error | null) => void) => void;
}

export const isSafeServiceId = (serviceId: string): boolean =>
  SERVICE_ID_PATTERN.test(serviceId);

export function parseProfileImportPlan(input: unknown): ProfileImportPlan {
  if (!input || typeof input !== 'object') {
    throw new Error('Invalid import plan');
  }

  const plan = input as Partial<ProfileImportPlan>;
  if (!Array.isArray(plan.serviceIds) || plan.serviceIds.length === 0) {
    throw new Error('Choose at least one service');
  }

  if (!plan.serviceIds.every(serviceId => isSafeServiceId(serviceId))) {
    throw new Error('Invalid service id');
  }

  return {
    serviceIds: [...new Set(plan.serviceIds)],
    includeSessions: Boolean(plan.includeSessions),
    merge: Boolean(plan.merge),
  };
}

export function parseServiceIdList(value: unknown): string[] {
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (serviceId): serviceId is string =>
        typeof serviceId === 'string' && isSafeServiceId(serviceId),
    );
  } catch {
    return [];
  }
}

export function servicesToInsert(
  existingIds: ReadonlySet<string>,
  incoming: ServiceRow[],
  merge: boolean,
): ServiceRow[] {
  if (!merge) {
    return incoming;
  }

  return incoming.filter(service => !existingIds.has(service.serviceId));
}

export function workspacesForServices(
  workspaces: WorkspaceRow[],
  serviceIds: ReadonlySet<string>,
): WorkspaceRow[] {
  return workspaces.flatMap(workspace => {
    const services = parseServiceIdList(workspace.services).filter(serviceId =>
      serviceIds.has(serviceId),
    );
    if (services.length === 0) {
      return [];
    }

    return [{ ...workspace, services: JSON.stringify(services) }];
  });
}

export function mergeWorkspaceServiceIds(
  current: string[],
  incoming: string[],
): string[] {
  const seen = new Set(current);
  const next = [...current];
  for (const serviceId of incoming) {
    if (!seen.has(serviceId)) {
      seen.add(serviceId);
      next.push(serviceId);
    }
  }
  return next;
}

const jsonColumn = (value: unknown): string => {
  if (typeof value === 'string') {
    return value;
  }
  if (value == null) {
    return '{}';
  }
  return JSON.stringify(value);
};

const openDatabase = (
  filePath: string,
  readOnly: boolean,
): Promise<SqliteStatement> => {
  // Loaded lazily so unit tests of the pure helpers do not start the native driver.
  const mode = readOnly ? sqlite3.OPEN_READONLY : sqlite3.OPEN_READWRITE;

  return new Promise((resolve, reject) => {
    const database = new sqlite3.Database(
      filePath,
      mode,
      (error: Error | null) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(database);
      },
    );
  });
};

const run = (
  database: SqliteStatement,
  sql: string,
  params: unknown[] = [],
): Promise<void> =>
  new Promise((resolve, reject) => {
    database.run(sql, params, (error: Error | null) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });

const all = <T>(
  database: SqliteStatement,
  sql: string,
  params: unknown[] = [],
): Promise<T[]> =>
  new Promise((resolve, reject) => {
    database.all(sql, params, (error: Error | null, rows: unknown[]) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(rows as T[]);
    });
  });

const close = (database: SqliteStatement): Promise<void> =>
  new Promise((resolve, reject) => {
    database.close((error: Error | null) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });

async function withDatabase<T>(
  filePath: string,
  readOnly: boolean,
  task: (database: SqliteStatement) => Promise<T>,
): Promise<T> {
  const database = await openDatabase(filePath, readOnly);
  try {
    return await task(database);
  } finally {
    await close(database);
  }
}

async function readSource(databasePath: string): Promise<{
  services: ServiceRow[];
  recipes: RecipeRow[];
  workspaces: WorkspaceRow[];
}> {
  return withDatabase(databasePath, true, async database => {
    const services = await all<ServiceRow>(
      database,
      'SELECT serviceId, name, recipeId, settings, created_at, updated_at FROM services',
    );
    const recipes = await all<RecipeRow>(
      database,
      'SELECT recipeId, name, data, created_at, updated_at FROM recipes',
    );
    const workspaces = await all<WorkspaceRow>(
      database,
      'SELECT workspaceId, name, "order" AS workspaceOrder, services, data, created_at, updated_at FROM workspaces',
    );
    return { services, recipes, workspaces };
  });
}

const templateDatabasePath = (): string =>
  join(__dirname, '../internal-server/database/template.sqlite');

async function ensureTargetDatabase(targetRoot: string): Promise<string> {
  const targetPath = join(targetRoot, 'server.sqlite');
  if (await pathExists(targetPath)) {
    return targetPath;
  }

  await ensureDir(targetRoot);

  const template = await readFile(templateDatabasePath());
  await writeFile(targetPath, template);
  if (isWindows) {
    const stats = await stat(targetPath);
    // eslint-disable-next-line no-bitwise
    await chmod(targetPath, stats.mode | 146);
  }
  return targetPath;
}

// Statements share one transaction, so each write has to finish before the next.
/* eslint-disable no-await-in-loop */
async function insertRecipes(
  database: SqliteStatement,
  recipes: RecipeRow[],
): Promise<void> {
  for (const recipe of recipes) {
    await run(
      database,
      'INSERT OR IGNORE INTO recipes (name, recipeId, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      [
        recipe.name,
        recipe.recipeId,
        jsonColumn(recipe.data),
        recipe.created_at,
        recipe.updated_at,
      ],
    );
  }
}

async function insertServices(
  database: SqliteStatement,
  services: ServiceRow[],
): Promise<void> {
  for (const service of services) {
    await run(
      database,
      'INSERT INTO services (serviceId, name, recipeId, settings, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      [
        service.serviceId,
        service.name,
        service.recipeId,
        storedServiceSettings(service.settings),
        service.created_at,
        service.updated_at,
      ],
    );
  }
}

async function replaceWorkspaces(
  database: SqliteStatement,
  workspaces: WorkspaceRow[],
): Promise<void> {
  await run(database, 'DELETE FROM workspaces');
  for (const workspace of workspaces) {
    await run(
      database,
      'INSERT INTO workspaces (workspaceId, name, "order", services, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        workspace.workspaceId,
        workspace.name,
        workspace.workspaceOrder,
        workspace.services,
        jsonColumn(workspace.data),
        workspace.created_at,
        workspace.updated_at,
      ],
    );
  }
}

async function mergeWorkspaces(
  database: SqliteStatement,
  workspaces: WorkspaceRow[],
): Promise<void> {
  const existing = await all<{ workspaceId: string; services: string }>(
    database,
    'SELECT workspaceId, services FROM workspaces',
  );
  const byId = new Map(
    existing.map(workspace => [workspace.workspaceId, workspace.services]),
  );

  for (const workspace of workspaces) {
    const current = byId.get(workspace.workspaceId);
    if (current === undefined) {
      await run(
        database,
        'INSERT INTO workspaces (workspaceId, name, "order", services, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          workspace.workspaceId,
          workspace.name,
          workspace.workspaceOrder,
          workspace.services,
          jsonColumn(workspace.data),
          workspace.created_at,
          workspace.updated_at,
        ],
      );
    } else {
      const merged = mergeWorkspaceServiceIds(
        parseServiceIdList(current),
        parseServiceIdList(workspace.services),
      );
      await run(
        database,
        'UPDATE workspaces SET services = ? WHERE workspaceId = ?',
        [JSON.stringify(merged), workspace.workspaceId],
      );
    }
  }
}

export async function migrateStoredServiceSettings(
  databasePath: string,
): Promise<void> {
  if (!(await pathExists(databasePath))) {
    return;
  }

  await withDatabase(databasePath, false, async database => {
    const rows = await all<{ serviceId: string; settings: string }>(
      database,
      'SELECT serviceId, settings FROM services',
    );
    for (const row of rows) {
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(row.settings);
      } catch {
        parsed = null;
      }
      if (
        parsed &&
        typeof parsed === 'object' &&
        !Array.isArray(parsed) &&
        hasLegacyEcaKeys(
          parsed as Record<string, unknown>,
          ECA_SERVICE_SETTING_KEYS,
        )
      ) {
        await run(
          database,
          'UPDATE services SET settings = ? WHERE serviceId = ?',
          [storedServiceSettings(parsed), row.serviceId],
        );
      }
    }
  });
}

/* eslint-enable no-await-in-loop */

const partitionNamesFor = (serviceIds: string[]): string[] =>
  serviceIds.flatMap(serviceId => [
    `service-${serviceId}`,
    `sandbox-${serviceId}`,
  ]);

async function removeServicePartitions(targetRoot: string): Promise<void> {
  const partitionsDir = join(targetRoot, 'Partitions');
  if (!(await pathExists(partitionsDir))) {
    return;
  }

  const names = await readdir(partitionsDir);
  await Promise.all(
    names
      .filter(name => PARTITION_DIR_PATTERN.test(name))
      .map(name => remove(join(partitionsDir, name))),
  );
}

async function copyServicePartitions(
  legacyRoot: string,
  targetRoot: string,
  serviceIds: string[],
): Promise<void> {
  const sourceDir = join(legacyRoot, 'Partitions');
  const targetDir = join(targetRoot, 'Partitions');
  await Promise.all(
    partitionNamesFor(serviceIds).map(async name => {
      const source = join(sourceDir, name);
      if (!(await pathExists(source))) {
        return;
      }
      await copy(source, join(targetDir, name), { overwrite: true });
    }),
  );
}

export async function listLegacyServices(
  legacyRoot: string,
): Promise<ImportableService[]> {
  const databasePath = join(legacyRoot, 'server.sqlite');
  if (!(await pathExists(databasePath))) {
    return [];
  }

  const { services } = await readSource(databasePath);
  const partitionsDir = join(legacyRoot, 'Partitions');

  return Promise.all(
    services
      .filter(service => isSafeServiceId(service.serviceId))
      .map(async service => ({
        serviceId: service.serviceId,
        name: service.name,
        recipeId: service.recipeId,
        hasSession: await pathExists(
          join(partitionsDir, `service-${service.serviceId}`),
        ),
      })),
  );
}

const isSettingsRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

async function importLegacyAppSettings(
  legacyRoot: string,
  targetRoot: string,
  mergeGroups: boolean,
): Promise<Record<string, unknown>> {
  const sourcePath = join(legacyRoot, 'config', 'settings.json');
  const targetPath = join(targetRoot, 'config', 'settings.json');
  const source = (await pathExists(sourcePath))
    ? await readJson(sourcePath)
    : null;
  const targetRaw = (await pathExists(targetPath))
    ? await readJson(targetPath)
    : {};
  const target = hydrateEcaAppSettings(
    isSettingsRecord(targetRaw) ? targetRaw : {},
  );
  const next = mergeImportedAppSettings(
    {
      ...DEFAULT_APP_SETTINGS,
      ...target,
      server: LOCAL_SERVER,
    },
    isSettingsRecord(source) ? source : null,
    mergeGroups,
  );
  await ensureDir(join(targetRoot, 'config'));
  await outputJson(targetPath, persistEcaAppSettings(next), { spaces: 2 });
  return next;
}

export async function applyProfileImport(
  legacyRoot: string,
  targetRoot: string,
  plan: ProfileImportPlan,
): Promise<Record<string, unknown>> {
  const sourcePath = join(legacyRoot, 'server.sqlite');
  if (!(await pathExists(sourcePath))) {
    throw new Error('Ferdium profile database is missing');
  }

  const selectedIds = new Set(plan.serviceIds);
  const source = await readSource(sourcePath);
  const selectedServices = source.services.filter(service =>
    selectedIds.has(service.serviceId),
  );
  if (selectedServices.length === 0) {
    throw new Error('None of the selected services are in the Ferdium profile');
  }

  const recipeIds = new Set(selectedServices.map(service => service.recipeId));
  const recipes = source.recipes.filter(recipe =>
    recipeIds.has(recipe.recipeId),
  );
  const workspaces = workspacesForServices(source.workspaces, selectedIds);
  const targetPath = await ensureTargetDatabase(targetRoot);

  const insertedIds = await withDatabase(targetPath, false, async database => {
    const existing = await all<{ serviceId: string }>(
      database,
      'SELECT serviceId FROM services',
    );
    const toInsert = servicesToInsert(
      new Set(existing.map(service => service.serviceId)),
      selectedServices,
      plan.merge,
    );

    await run(database, 'BEGIN');
    try {
      if (!plan.merge) {
        await run(database, 'DELETE FROM services');
        await replaceWorkspaces(database, workspaces);
      }
      await insertRecipes(database, recipes);
      await insertServices(database, toInsert);
      if (plan.merge) {
        await mergeWorkspaces(database, workspaces);
      }
      await run(database, 'COMMIT');
    } catch (error) {
      await run(database, 'ROLLBACK');
      throw error;
    }

    return toInsert.map(service => service.serviceId);
  });

  if (!plan.merge) {
    await removeServicePartitions(targetRoot);
  }

  if (plan.includeSessions) {
    await copyServicePartitions(
      legacyRoot,
      targetRoot,
      plan.merge ? insertedIds : plan.serviceIds,
    );
  }

  return importLegacyAppSettings(legacyRoot, targetRoot, plan.merge);
}
