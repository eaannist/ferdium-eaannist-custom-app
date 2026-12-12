import type { ExecException } from 'node:child_process';
import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { ipcRenderer } from 'electron';
import fastFolderSize from 'fast-folder-size';
import { pathExists } from 'fs-extra';

import { getServicePartitionsDirectory } from '../../helpers/service-helpers';

const debug = require('../../preload-safe-debug')('Ferdium:LocalApi');

const folderSize = async (root: string): Promise<number> => {
  let entries;
  try {
    entries = await readdir(root, { withFileTypes: true });
  } catch {
    return 0;
  }

  const sizes = await Promise.all(
    entries.map(async entry => {
      const fullPath = join(root, entry.name);
      if (entry.isDirectory()) {
        return folderSize(fullPath);
      }
      if (!entry.isFile()) {
        return 0;
      }

      try {
        const info = await stat(fullPath);
        return info.size;
      } catch {
        return 0;
      }
    }),
  );

  return sizes.reduce((total, size) => total + size, 0);
};

export default class LocalApi {
  // Settings
  getAppSettings(type: string) {
    return new Promise(resolve => {
      ipcRenderer.once('appSettings', (_event, resp) => {
        debug('LocalApi::getAppSettings resolves', resp.type, resp.data);
        resolve(resp);
      });

      ipcRenderer.send('getAppSettings', type);
    });
  }

  async updateAppSettings(type: string, data: any) {
    debug('LocalApi::updateAppSettings resolves', type, data);
    ipcRenderer.send('updateAppSettings', {
      type,
      data,
    });
  }

  // Services
  async getAppCacheSize() {
    const partitionsDir = getServicePartitionsDirectory();
    if (!(await pathExists(partitionsDir))) {
      return 0;
    }

    const measured = await new Promise<number>(resolve => {
      fastFolderSize(
        partitionsDir,
        (err: ExecException | null, bytes: number | undefined) => {
          if (err || bytes === undefined || !Number.isFinite(bytes)) {
            resolve(Number.NaN);
            return;
          }

          resolve(bytes);
        },
      );
    });

    const bytes = Number.isFinite(measured)
      ? measured
      : await folderSize(partitionsDir);
    debug('LocalApi::getAppCacheSize resolves', bytes);
    return bytes;
  }

  async clearCache(serviceId: string | null = null) {
    const targetsToClear = {
      storages: [
        'filesystem',
        'indexdb',
        'shadercache',
        'serviceworkers',
        'cachestorage',
      ],
    };
    await ipcRenderer.invoke('clear-storage-data', {
      serviceId,
      targetsToClear,
    });
    return ipcRenderer.invoke('clear-cache', { serviceId });
  }
}
