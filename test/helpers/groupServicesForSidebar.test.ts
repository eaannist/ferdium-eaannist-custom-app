import type { IServiceGroup } from '../../src/config';
import {
  groupServicesForSidebar,
  reorderVisibleGroups,
} from '../../src/helpers/groupServicesForSidebar';

describe('groupServicesForSidebar', () => {
  const groups: IServiceGroup[] = [
    {
      id: 'g1',
      name: 'Work',
      color: '#e53935',
      collapsed: false,
      order: 1,
    },
    {
      id: 'g2',
      name: 'Personal',
      color: '#3949ab',
      collapsed: false,
      order: 0,
    },
  ];

  it('lists ungrouped services before groups', () => {
    const services = [
      { id: 's1', groupId: '' },
      { id: 's2', groupId: 'g1' },
    ];

    const blocks = groupServicesForSidebar(services, groups);

    expect(blocks[0].kind).toBe('ungrouped');
    expect(blocks[0].kind === 'ungrouped' && blocks[0].services).toEqual([
      { id: 's1', groupId: '' },
    ]);
  });

  it('orders groups by order field', () => {
    const services = [{ id: 's1', groupId: 'g1' }];

    const blocks = groupServicesForSidebar(services, groups);

    expect(blocks[1].kind).toBe('group');
    expect(blocks[1].kind === 'group' && blocks[1].group.id).toBe('g2');
    expect(blocks[2].kind).toBe('group');
    expect(blocks[2].kind === 'group' && blocks[2].group.id).toBe('g1');
  });

  it('treats unknown group ids as ungrouped', () => {
    const services = [{ id: 's1', groupId: 'missing' }];

    const blocks = groupServicesForSidebar(services, groups);

    expect(blocks[0].kind).toBe('ungrouped');
    expect(blocks[0].kind === 'ungrouped' && blocks[0].services).toEqual([
      { id: 's1', groupId: 'missing' },
    ]);
  });

  it('reorders visible groups and keeps hidden groups in place', () => {
    const hidden: IServiceGroup = {
      id: 'g0',
      name: 'Empty',
      color: '#43a047',
      collapsed: false,
      order: 0,
    };
    const ordered = [
      { ...groups[1], order: 1 },
      { ...groups[0], order: 2 },
    ];

    const next = reorderVisibleGroups([hidden, ...ordered], ['g2', 'g1'], 1, 0);

    expect(next.map(group => group.id)).toEqual(['g0', 'g1', 'g2']);
    expect(next.map(group => group.order)).toEqual([0, 1, 2]);
  });
});
