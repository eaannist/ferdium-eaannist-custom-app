import { join } from 'node:path';
import { app } from 'electron';
import {
  ensureDir,
  outputJson,
  outputJsonSync,
  pathExists,
  pathExistsSync,
  readJson,
  readdirSync,
  remove,
  removeSync,
} from 'fs-extra';
import { LOCAL_SERVER } from '../config';
import { userDataPath } from '../environment-remote';
import type Settings from './Settings';
import {
  type ImportableService,
  type ProfileImportPlan,
  applyProfileImport,
  listLegacyServices,
  parseProfileImportPlan,
} from './profileImport';

export type LocalProfileMode = 'import' | 'fresh' | 'existing';

export const localProfileFlagPath = (): string =>
  userDataPath('config', 'local-profile.json');

export const legacyFerdiumUserDataPath = (): string =>
  join(app.getPath('appData'), 'Ferdium');

export const appSettingsFilePath = (): string =>
  userDataPath('config', 'settings.json');

export const pendingProfileImportPath = (): string =>
  userDataPath('config', 'pending-profile-import.json');

export async function writeLocalProfile(mode: LocalProfileMode): Promise<void> {
  await ensureDir(userDataPath('config'));
  await outputJson(localProfileFlagPath(), { mode, initializedAt: Date.now() });
}

export async function hasLocalProfileFlag(): Promise<boolean> {
  return pathExists(localProfileFlagPath());
}

export const pendingDataWipePath = (): string =>
  join(app.getPath('temp'), 'ferdiumeca-wipe-profile');

export async function ensureLocalProfileForExistingUsers(): Promise<void> {
  if (await hasLocalProfileFlag()) {
    return;
  }

  // A fresh settings file uses the local server by default. That is not an
  // existing profile: the first-run screen stays until a database is present.
  if (!(await pathExists(userDataPath('server.sqlite')))) {
    return;
  }

  if (!(await pathExists(appSettingsFilePath()))) {
    return;
  }

  const settings = await readJson(appSettingsFilePath());
  if (settings.server === LOCAL_SERVER) {
    await writeLocalProfile('existing');
  }
}

export function queueLocalDataWipe(): void {
  outputJsonSync(pendingDataWipePath(), { requestedAt: Date.now() });
}

export function consumePendingDataWipe(): void {
  if (!pathExistsSync(pendingDataWipePath())) {
    return;
  }

  const root = userDataPath();
  let failed = false;
  if (pathExistsSync(root)) {
    for (const name of readdirSync(root)) {
      try {
        removeSync(join(root, name));
      } catch {
        failed = true;
      }
    }
  }

  if (!failed) {
    removeSync(pendingDataWipePath());
  }
}

export async function getLocalProfileState(): Promise<{
  hasProfile: boolean;
  canImportFromFerdium: boolean;
}> {
  await ensureLocalProfileForExistingUsers();

  const hasProfile = await hasLocalProfileFlag();
  const legacyPath = legacyFerdiumUserDataPath();
  const canImportFromFerdium = await pathExists(legacyPath);

  return { hasProfile, canImportFromFerdium };
}

async function resetFreshProfileData(): Promise<void> {
  const sqlitePath = userDataPath('server.sqlite');
  const partitionsPath = userDataPath('Partitions');

  if (await pathExists(sqlitePath)) {
    await remove(sqlitePath);
  }

  if (await pathExists(partitionsPath)) {
    await remove(partitionsPath);
  }

  await ensureDir(partitionsPath);
}

export async function completeLocalProfile(settings: Settings): Promise<void> {
  if (await pathExists(pendingProfileImportPath())) {
    await remove(pendingProfileImportPath());
  }

  await resetFreshProfileData();
  settings.set({ server: LOCAL_SERVER });
  await writeLocalProfile('fresh');
}

export async function inspectLegacyProfile(): Promise<ImportableService[]> {
  return listLegacyServices(legacyFerdiumUserDataPath());
}

export async function queueProfileImport(
  input: unknown,
  settings: Settings,
): Promise<void> {
  const plan = parseProfileImportPlan(input);
  await ensureDir(userDataPath('config'));
  await outputJson(pendingProfileImportPath(), plan);
  settings.set({ server: LOCAL_SERVER });

  if (!(await hasLocalProfileFlag())) {
    await writeLocalProfile('import');
  }
}

export async function applyPendingProfileImport(
  settings: Settings,
): Promise<boolean> {
  const pendingPath = pendingProfileImportPath();
  if (!(await pathExists(pendingPath))) {
    return false;
  }

  const plan = parseProfileImportPlan(
    await readJson(pendingPath),
  ) satisfies ProfileImportPlan;
  const imported = await applyProfileImport(
    legacyFerdiumUserDataPath(),
    userDataPath(),
    plan,
  );
  settings.set(imported);
  await remove(pendingPath);
  return true;
}
