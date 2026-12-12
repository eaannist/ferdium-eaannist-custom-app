import { join } from 'node:path';
import { api as electronApi } from './electron-util';
import { isWindows } from './environment';

export const { app } = electronApi;
export const ferdiumVersion: string = app.getVersion();
export const ferdiumLocale: string = app.getLocale();

// Set app directory before loading user modules
if (process.env.FERDIUM_APPDATA_DIR != null) {
  app.setPath('appData', process.env.FERDIUM_APPDATA_DIR);
  app.setPath('userData', app.getPath('appData'));
} else if (process.env.PORTABLE_EXECUTABLE_DIR != null) {
  app.setPath(
    'appData',
    join(process.env.PORTABLE_EXECUTABLE_DIR, 'FerdiumECAAppData'),
  );
  app.setPath('userData', join(app.getPath('appData'), 'FerdiumECAAppData'));
} else if (isWindows && process.env.APPDATA != null) {
  // Packaged builds keep their profile away from the original Ferdium folder.
  app.setPath('appData', process.env.APPDATA);
  app.setPath('userData', join(app.getPath('appData'), 'FerdiumECA'));
} else {
  app.setPath('userData', join(app.getPath('appData'), 'FerdiumECA'));
}

export const isDevMode: boolean =
  process.env.ELECTRON_IS_DEV === undefined
    ? !app.isPackaged
    : Number.parseInt(process.env.ELECTRON_IS_DEV, 10) === 1;
if (isDevMode) {
  const devProfile = isWindows ? 'FerdiumDev' : 'FerdiumECADev';
  app.setPath('userData', join(app.getPath('appData'), devProfile));
}

export const userDataPath = (...segments: string[]): string => {
  return join(app.getPath('userData'), ...[segments].flat());
};

export const userDataRecipesPath = (...segments: string[]): string => {
  return userDataPath('recipes', ...[segments].flat());
};

export const userDataCertsPath = (...segments: string[]): string => {
  return userDataPath('certs', ...[segments].flat());
};

export const API_VERSION: string = 'v1';
// For deeplink protocol: 'ferdiumeca' or 'ferdiumeca-dev' if we want '{DEEPLINK_PROTOCOL_CLIENT}://'
export const protocolClient = isDevMode ? 'ferdiumeca-dev' : 'ferdiumeca';
