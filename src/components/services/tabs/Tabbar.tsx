import { inject, observer } from 'mobx-react';
import { Component, type ReactNode } from 'react';

import type { Stores } from '../../../@types/stores.types';
import type { Actions } from '../../../actions/lib/actions';
import type { IServiceGroup } from '../../../config';
import { groupServicesForSidebar } from '../../../helpers/groupServicesForSidebar';
import type Service from '../../../models/Service';
import TabBarGroupHeader from './TabBarGroupHeader';
import TabBarSortableList from './TabBarSortableList';

interface IProps {
  useHorizontalStyle: boolean;
  showMessageBadgeWhenMutedSetting: boolean;
  showServiceNameSetting: boolean;
  showMessageBadgesEvenWhenMuted: boolean;
  services: Service[];
  setActive: (args: { serviceId: string }) => void;
  openSettings: (args: { path: string }) => void;
  enableToolTip: () => void;
  disableToolTip: () => void;
  reorder: (args: { oldIndex: number; newIndex: number }) => void;
  reload: (args: { serviceId: string }) => void;
  toggleNotifications: (args: { serviceId: string }) => void;
  toggleAudio: (args: { serviceId: string }) => void;
  toggleDarkMode: (args: { serviceId: string }) => void;
  deleteService: (args: { serviceId: string }) => void;
  clearCache: (args: { serviceId: string }) => void;
  updateService: (args: {
    serviceId: string;
    serviceData: { isEnabled: boolean; isMediaPlaying: boolean };
    redirect: boolean;
  }) => void;
  stores?: Stores;
  actions?: Actions;
}

@inject('stores', 'actions')
@observer
class TabBar extends Component<IProps> {
  shouldPreventSorting = event => event.target.tagName !== 'LI';

  toggleService = (args: { serviceId: string; isEnabled: boolean }) => {
    const { updateService } = this.props;

    if (args.serviceId) {
      updateService({
        serviceId: args.serviceId,
        serviceData: {
          isEnabled: args.isEnabled,
          isMediaPlaying: false,
        },
        redirect: false,
      });
    }
  };

  disableService({ serviceId }) {
    this.toggleService({ serviceId, isEnabled: false });
  }

  enableService({ serviceId }) {
    this.toggleService({ serviceId, isEnabled: true });
  }

  toggleGroupCollapsed = (groupId: string): void => {
    const groups: IServiceGroup[] =
      this.props.stores!.settings.all.app.serviceGroups ?? [];

    this.props.actions!.settings.update({
      type: 'app',
      data: {
        serviceGroups: groups.map(group =>
          group.id === groupId
            ? { ...group, collapsed: !group.collapsed }
            : group,
        ),
      },
    });
  };

  makeOnSortEnd = (sectionServices: Service[]) => {
    const { enableToolTip, reorder, stores } = this.props;
    const { showDisabledServices } = stores!.settings.all.app;
    const reorderList = showDisabledServices
      ? stores!.services.all
      : stores!.services.all.filter(service => service.isEnabled);

    return ({ oldIndex, newIndex }: { oldIndex: number; newIndex: number }) => {
      enableToolTip();

      const moved = sectionServices[oldIndex];
      const target = sectionServices[newIndex];

      reorder({
        oldIndex: reorderList.findIndex(service => service.id === moved.id),
        newIndex: reorderList.findIndex(service => service.id === target.id),
      });
    };
  };

  renderSortableList(
    key: string,
    sectionServices: Service[],
    groupOutlineColor?: string,
  ): ReactNode {
    if (sectionServices.length === 0) {
      return null;
    }

    const {
      setActive,
      openSettings,
      disableToolTip,
      reload,
      toggleNotifications,
      toggleAudio,
      toggleDarkMode,
      deleteService,
      clearCache,
      useHorizontalStyle,
      showMessageBadgeWhenMutedSetting,
      showServiceNameSetting,
      showMessageBadgesEvenWhenMuted,
    } = this.props;

    const axis = useHorizontalStyle ? 'x' : 'y';

    return (
      <TabBarSortableList
        key={key}
        // @ts-expect-error Fix me
        services={sectionServices}
        setActive={setActive}
        onSortEnd={this.makeOnSortEnd(sectionServices)}
        onSortStart={disableToolTip}
        shouldCancelStart={this.shouldPreventSorting}
        reload={reload}
        toggleNotifications={toggleNotifications}
        toggleAudio={toggleAudio}
        toggleDarkMode={toggleDarkMode}
        deleteService={deleteService}
        clearCache={clearCache}
        disableService={args => this.disableService(args)}
        enableService={args => this.enableService(args)}
        openSettings={openSettings}
        distance={20}
        axis={axis}
        lockAxis={axis}
        helperClass="is-reordering"
        showMessageBadgeWhenMutedSetting={showMessageBadgeWhenMutedSetting}
        showServiceNameSetting={showServiceNameSetting}
        showMessageBadgesEvenWhenMuted={showMessageBadgesEvenWhenMuted}
        useHorizontalStyle={useHorizontalStyle}
        groupOutlineColor={groupOutlineColor}
      />
    );
  }

  render() {
    const { services, stores } = this.props;
    const serviceGroups: IServiceGroup[] =
      stores!.settings.all.app.serviceGroups ?? [];
    const blocks = groupServicesForSidebar(services, serviceGroups);

    return (
      <div className="sidebar__services">
        {blocks.map(block => {
          if (block.services.length === 0) {
            return null;
          }

          if (block.kind === 'ungrouped') {
            return this.renderSortableList('ungrouped', block.services);
          }

          const unreadCount = block.services.reduce(
            (sum, service) => sum + service.unreadDirectMessageCount,
            0,
          );

          return (
            <div key={block.group.id} className="tab-group">
              <TabBarGroupHeader
                group={block.group}
                unreadCount={unreadCount}
                onToggle={this.toggleGroupCollapsed}
              />
              {block.group.collapsed
                ? null
                : this.renderSortableList(
                    block.group.id,
                    block.services,
                    block.group.color,
                  )}
            </div>
          );
        })}
      </div>
    );
  }
}

export default TabBar;
