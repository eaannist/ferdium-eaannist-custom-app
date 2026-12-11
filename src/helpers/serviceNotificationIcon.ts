import { join } from 'node:path';
import { ensureDirSync, outputFileSync, pathExistsSync } from 'fs-extra';
import { userDataPath } from '../environment-remote';
import type Service from '../models/Service';
import { buildNotificationIconCacheFileName } from './notificationIconCache';
import {
  buildServiceIconImageFilter,
  buildServiceIconTintColor,
  clampServiceIconTint,
} from './serviceIconStyle';

const debug = require('../preload-safe-debug')('Ferdium:NotificationIcon');

const ICON_SIZE = 128;

function toImageSrc(iconUrl: string): string {
  if (
    iconUrl.startsWith('http:') ||
    iconUrl.startsWith('https:') ||
    iconUrl.startsWith('file:') ||
    iconUrl.startsWith('data:')
  ) {
    return iconUrl;
  }

  return `file://${iconUrl.replaceAll('\\', '/')}`;
}

async function rasterizeServiceNotificationIcon(
  service: Service,
): Promise<Buffer | undefined> {
  const img = new Image();
  const src = toImageSrc(service.icon);

  await new Promise<void>((resolve, reject) => {
    img.addEventListener('load', () => resolve(), { once: true });
    img.addEventListener(
      'error',
      () => reject(new Error('Failed to load service icon')),
      { once: true },
    );
    img.src = src;
  });

  const canvas = document.createElement('canvas');
  canvas.width = ICON_SIZE;
  canvas.height = ICON_SIZE;
  const context = canvas.getContext('2d');

  if (!context) {
    return undefined;
  }

  const filter = buildServiceIconImageFilter(
    service.iconHue,
    service.iconSaturation,
    service.isEnabled,
  );

  if (filter) {
    context.filter = filter;
  }

  const scale = Math.min(ICON_SIZE / img.width, ICON_SIZE / img.height);
  const drawWidth = img.width * scale;
  const drawHeight = img.height * scale;
  const offsetX = (ICON_SIZE - drawWidth) / 2;
  const offsetY = (ICON_SIZE - drawHeight) / 2;

  context.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
  context.filter = 'none';

  const tint = clampServiceIconTint(service.iconTint);

  if (tint > 0) {
    context.save();
    context.globalCompositeOperation = 'source-atop';
    context.globalAlpha = tint / 100;
    context.fillStyle = buildServiceIconTintColor(
      service.iconHue,
      service.iconSaturation,
    );
    context.fillRect(0, 0, ICON_SIZE, ICON_SIZE);
    context.restore();
  }

  const dataUrl = canvas.toDataURL('image/png');
  const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');

  return Buffer.from(base64, 'base64');
}

export async function resolveServiceNotificationIconPath(
  service: Service,
): Promise<string | undefined> {
  const cacheDir = userDataPath('cache', 'notification-icons');
  const fileName = buildNotificationIconCacheFileName({
    serviceId: service.id,
    iconSource: service.icon,
    iconHue: service.iconHue,
    iconSaturation: service.iconSaturation,
    iconTint: service.iconTint,
    isEnabled: service.isEnabled,
  });
  const filePath = join(cacheDir, fileName);

  if (pathExistsSync(filePath)) {
    return filePath;
  }

  try {
    const png = await rasterizeServiceNotificationIcon(service);

    if (!png) {
      return undefined;
    }

    ensureDirSync(cacheDir);
    outputFileSync(filePath, png);

    return filePath;
  } catch (error) {
    debug('Failed to render notification icon', error);

    return undefined;
  }
}
