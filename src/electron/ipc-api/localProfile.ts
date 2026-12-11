import { app, ipcMain } from 'electron';
import type Settings from '../Settings';
import {
  completeLocalProfile,
  getLocalProfileState,
  importFerdiumSessionsOnly,
} from '../localProfile';

export default (params: { settings: Settings }) => {
  ipcMain.handle('local-profile:get-state', async () => getLocalProfileState());

  ipcMain.handle(
    'local-profile:complete',
    async (_event, mode: 'import' | 'fresh') => {
      await completeLocalProfile(mode, params.settings);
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
