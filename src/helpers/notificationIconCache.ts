import { createHash } from 'node:crypto';

export type NotificationIconCacheParams = {
  serviceId: string;
  iconSource: string;
  iconHue: number;
  iconSaturation: number;
  iconTint: number;
  isEnabled: boolean;
};

export function buildNotificationIconCacheFileName(
  params: NotificationIconCacheParams,
): string {
  const payload = [
    params.serviceId,
    params.iconSource,
    String(params.iconHue),
    String(params.iconSaturation),
    String(params.iconTint),
    params.isEnabled ? '1' : '0',
  ].join('\0');

  return `${createHash('sha256').update(payload).digest('hex').slice(0, 32)}.png`;
}
