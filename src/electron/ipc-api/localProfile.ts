import { app, ipcMain } from 'electron';
import type Settings from '../Settings';
import {
  completeLocalProfile,
  getLocalProfileState,
  inspectLegacyProfile,
  queueLocalDataWipe,
  queueProfileImport,
} from '../localProfile';

const debug = require('../../preload-safe-debug')('Ferdium:LocalProfile');

export default (params: { settings: { app: Settings } }) => {
  ipcMain.handle('local-profile:get-state', async () => getLocalProfileState());

  ipcMain.handle('local-profile:inspect', async () => inspectLegacyProfile());

  ipcMain.handle('local-profile:complete', async () => {
    try {
      await completeLocalProfile(params.settings.app);
    } catch (error) {
      debug('Unable to finish local profile setup', error);
      throw error;
    }
    app.relaunch();
    app.exit(0);
  });

  ipcMain.handle('local-profile:wipe', async () => {
    try {
      queueLocalDataWipe();
    } catch (error) {
      debug('Unable to queue a local data wipe', error);
      throw error;
    }
    app.relaunch();
    app.exit(0);
  });

  ipcMain.handle('local-profile:import', async (_event, plan: unknown) => {
    try {
      await queueProfileImport(plan, params.settings.app);
    } catch (error) {
      debug('Unable to queue a Ferdium profile import', error);
      throw error;
    }
    app.relaunch();
    app.exit(0);
  });
};
