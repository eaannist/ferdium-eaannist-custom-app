export function formatServiceNotificationTitle(
  serviceName: string,
  pageTitle: string,
  isPrivate: boolean,
): string {
  if (isPrivate) {
    return serviceName;
  }

  const trimmedTitle = pageTitle.trim();

  if (!trimmedTitle || trimmedTitle === serviceName) {
    return serviceName;
  }

  return `${serviceName} — ${trimmedTitle}`;
}
