import { buildNotificationIconCacheFileName } from '../../src/helpers/notificationIconCache';

describe('buildNotificationIconCacheFileName', () => {
  const base = {
    serviceId: 'svc-1',
    iconSource: '/recipes/slack/icon.svg',
    iconHue: 0,
    iconSaturation: 100,
    iconLetters: '',
    isEnabled: true,
  };

  it('returns the same file name for the same cache inputs', () => {
    const first = buildNotificationIconCacheFileName(base);
    const second = buildNotificationIconCacheFileName({ ...base });

    expect(first).toEqual(second);
    expect(first).toMatch(/^[\da-f]{32}\.png$/);
  });

  it('returns a different file name when a cache field changes', () => {
    const unchanged = buildNotificationIconCacheFileName(base);
    const withHue = buildNotificationIconCacheFileName({
      ...base,
      iconHue: 90,
    });

    expect(withHue).not.toEqual(unchanged);
  });
});
