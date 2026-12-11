import type { IServiceGroup } from '../config';

export type SidebarServiceBlock<T extends { groupId?: string }> =
  | { kind: 'ungrouped'; services: T[] }
  | { kind: 'group'; group: IServiceGroup; services: T[] };

export function groupServicesForSidebar<T extends { groupId?: string }>(
  services: T[],
  serviceGroups: IServiceGroup[],
): SidebarServiceBlock<T>[] {
  const knownGroupIds = new Set(serviceGroups.map(group => group.id));
  const servicesByGroupId = new Map<string, T[]>();

  for (const group of serviceGroups) {
    servicesByGroupId.set(group.id, []);
  }

  const ungrouped: T[] = [];

  for (const service of services) {
    const groupId = (service.groupId ?? '').trim();

    if (!groupId || !knownGroupIds.has(groupId)) {
      ungrouped.push(service);
    } else {
      servicesByGroupId.get(groupId)!.push(service);
    }
  }

  const sortedGroups = [...serviceGroups].sort((a, b) => a.order - b.order);
  const blocks: SidebarServiceBlock<T>[] = [
    { kind: 'ungrouped', services: ungrouped },
  ];

  for (const group of sortedGroups) {
    blocks.push({
      kind: 'group',
      group,
      services: servicesByGroupId.get(group.id) ?? [],
    });
  }

  return blocks;
}
