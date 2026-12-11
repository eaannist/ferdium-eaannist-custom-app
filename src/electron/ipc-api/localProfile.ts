import { app, ipcMain } from 'electron';
import type Settings from '../Settings';
import {
  completeLocalProfile,
  getLocalProfileState,
  importFerdiumSessionsOnly,
} from '../localProfile';

const debug = require('../../preload-safe-debug')('Ferdium:LocalProfile');

export default (params: { settings: { app: Settings } }) => {
  ipcMain.handle('local-profile:get-state', async () => getLocalProfileState());

  ipcMain.handle(
    'local-profile:complete',
    async (_event, mode: 'import' | 'fresh') => {
      try {
        await completeLocalProfile(mode, params.settings.app);
      } catch (error) {
        debug('Unable to finish local profile setup', error);
        throw error;
      }
      app.relaunch();
      app.exit(0);
    },
  );

  ipcMain.handle('local-profile:import-sessions', async () => {
    await importFerdiumSessionsOnly();
    app.relaunch();
    app.exit(0);
  });
};
