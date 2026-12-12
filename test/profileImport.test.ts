import {
  mergeWorkspaceServiceIds,
  parseProfileImportPlan,
  parseServiceIdList,
  servicesToInsert,
  workspacesForServices,
} from '../src/electron/profileImport';

const serviceA = '11111111-1111-4111-8111-111111111111';
const serviceB = '22222222-2222-4222-8222-222222222222';

const row = (serviceId: string) => ({
  serviceId,
  name: serviceId,
  recipeId: 'github',
  settings: '{}',
  created_at: null,
  updated_at: null,
});

describe('profile import planning', () => {
  it('rejects service ids that are not uuids', () => {
    expect(() =>
      parseProfileImportPlan({
        serviceIds: ['../Partitions'],
        includeSessions: true,
        merge: false,
      }),
    ).toThrow('Invalid service id');
  });

  it('keeps only services that are not already in the target when merging', () => {
    const incoming = [row(serviceA), row(serviceB)];

    expect(
      servicesToInsert(new Set([serviceA]), incoming, true).map(
        service => service.serviceId,
      ),
    ).toEqual([serviceB]);
    expect(servicesToInsert(new Set([serviceA]), incoming, false)).toEqual(
      incoming,
    );
  });

  it('drops workspace membership for services that were not selected', () => {
    const workspaces = workspacesForServices(
      [
        {
          workspaceId: 'workspace-1',
          name: 'Work',
          workspaceOrder: 1,
          services: JSON.stringify([serviceA, serviceB]),
          data: '{}',
          created_at: null,
          updated_at: null,
        },
      ],
      new Set([serviceB]),
    );

    expect(parseServiceIdList(workspaces[0].services)).toEqual([serviceB]);
  });

  it('appends imported services onto an existing workspace without duplicates', () => {
    expect(mergeWorkspaceServiceIds([serviceA], [serviceA, serviceB])).toEqual([
      serviceA,
      serviceB,
    ]);
  });
});
