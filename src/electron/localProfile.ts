import { join } from 'node:path';
import { app } from 'electron';
import {
  copy,
  ensureDir,
  outputJson,
  pathExists,
  readJson,
  remove,
} from 'fs-extra';
import type Settings from './Settings';
import { LOCAL_SERVER } from '../config';
import { userDataPath } from '../environment-remote';

export type LocalProfileMode = 'import' | 'fresh' | 'existing';

export const localProfileFlagPath = (): string =>
  userDataPath('config', 'local-profile.json');

export const legacyFerdiumUserDataPath = (): string =>
  join(app.getPath('appData'), 'Ferdium');

export const appSettingsFilePath = (): string =>
  userDataPath('config', 'settings.json');

export async function writeLocalProfile(mode: LocalProfileMode): Promise<void> {
  await ensureDir(userDataPath('config'));
  await outputJson(localProfileFlagPath(), { mode, initializedAt: Date.now() });
}

export async function hasLocalProfileFlag(): Promise<boolean> {
  return pathExists(localProfileFlagPath());
}

export async function ensureLocalProfileForExistingUsers(): Promise<void> {
  if (await hasLocalProfileFlag()) {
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

async function copyPathFromLegacy(relativePath: string): Promise<void> {
  const legacyPath = join(legacyFerdiumUserDataPath(), relativePath);
  const targetPath = join(userDataPath(), relativePath);

  if (!(await pathExists(legacyPath))) {
    return;
  }

  await copy(legacyPath, targetPath, { overwrite: true });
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

export async function completeLocalProfile(
  mode: 'import' | 'fresh',
  settings: Settings,
): Promise<void> {
  if (mode === 'import') {
    await copyPathFromLegacy('server.sqlite');
    await copyPathFromLegacy('Partitions');
  } else {
    await resetFreshProfileData();
  }

  settings.set({ server: LOCAL_SERVER });
  await writeLocalProfile(mode);
}

export async function importFerdiumSessionsOnly(): Promise<void> {
  await copyPathFromLegacy('Partitions');
}
