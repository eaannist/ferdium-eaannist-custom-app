import type { IServiceGroup } from '../../src/config';
import { groupServicesForSidebar } from '../../src/helpers/groupServicesForSidebar';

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
});
