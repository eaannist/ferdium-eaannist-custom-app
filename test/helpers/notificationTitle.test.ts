import { formatServiceNotificationTitle } from '../../src/helpers/notificationTitle';

describe('formatServiceNotificationTitle', () => {
  it('returns only the service name in private mode', () => {
    expect(
      formatServiceNotificationTitle('Slack', 'New message', true),
    ).toEqual('Slack');
  });

  it('returns only the service name when the page title is empty', () => {
    expect(formatServiceNotificationTitle('Slack', '', false)).toEqual('Slack');
    expect(formatServiceNotificationTitle('Slack', '   ', false)).toEqual(
      'Slack',
    );
  });

  it('combines service name and page title when they differ', () => {
    expect(formatServiceNotificationTitle('Slack', 'Alice', false)).toEqual(
      'Slack — Alice',
    );
  });

  it('returns only the service name when the page title matches the service name', () => {
    expect(formatServiceNotificationTitle('Slack', 'Slack', false)).toEqual(
      'Slack',
    );
  });
});
