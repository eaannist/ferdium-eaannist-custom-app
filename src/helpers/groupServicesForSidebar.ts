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
    const groupId =
      typeof service.groupId === 'string' ? service.groupId.trim() : '';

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

export function plainServiceGroup(
  group: IServiceGroup,
  overrides: Partial<IServiceGroup> = {},
): IServiceGroup {
  return {
    id: String(group.id),
    name: String(overrides.name ?? group.name),
    color: String(overrides.color ?? group.color),
    collapsed: Boolean(overrides.collapsed ?? group.collapsed),
    order: Number(overrides.order ?? group.order),
  };
}

function plainGroup(group: IServiceGroup, order: number): IServiceGroup {
  return plainServiceGroup(group, { order });
}

export function reorderVisibleGroups(
  groups: IServiceGroup[],
  visibleIds: string[],
  oldIndex: number,
  newIndex: number,
): IServiceGroup[] {
  const sorted = [...groups].sort((a, b) => a.order - b.order);
  const visibleIdSet = new Set(visibleIds);
  const visible = sorted.filter(group => visibleIdSet.has(group.id));

  if (
    oldIndex === newIndex ||
    oldIndex < 0 ||
    newIndex < 0 ||
    oldIndex >= visible.length ||
    newIndex >= visible.length
  ) {
    return sorted.map((group, order) => plainGroup(group, order));
  }

  const reorderedVisible = [...visible];
  const [moved] = reorderedVisible.splice(oldIndex, 1);
  reorderedVisible.splice(newIndex, 0, moved);

  let visibleCursor = 0;
  const next = sorted.map(group => {
    if (!visibleIdSet.has(group.id)) {
      return group;
    }

    const replacement = reorderedVisible[visibleCursor];
    visibleCursor += 1;
    return replacement;
  });

  return next.map((group, order) => plainGroup(group, order));
}
