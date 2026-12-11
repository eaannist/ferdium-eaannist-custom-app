import { inject, observer } from 'mobx-react';
import { Component, type ReactNode } from 'react';

import type { Stores } from '../../../@types/stores.types';
import type { Actions } from '../../../actions/lib/actions';
import type { IServiceGroup } from '../../../config';
import {
  groupServicesForSidebar,
  plainServiceGroup,
  reorderVisibleGroups,
} from '../../../helpers/groupServicesForSidebar';
import type Service from '../../../models/Service';
import TabBarGroupList, { type ISidebarGroupBlock } from './TabBarGroupList';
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
  shouldPreventSorting = (event: { target: EventTarget | null }): boolean => {
    const { target } = event;
    if (!(target instanceof Element)) {
      return true;
    }

    if (target.closest('button, a, input, textarea, select')) {
      return true;
    }

    return !target.closest('.tab-item');
  };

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
          plainServiceGroup(
            group,
            group.id === groupId ? { collapsed: !group.collapsed } : undefined,
          ),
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
    groupBorderColor?: string,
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
        deleteService={deleteService}
        clearCache={clearCache}
        disableService={args => this.disableService(args)}
        enableService={args => this.enableService(args)}
        openSettings={openSettings}
        distance={8}
        helperContainer={() => document.body}
        axis={axis}
        lockAxis={axis}
        helperClass="is-reordering"
        showMessageBadgeWhenMutedSetting={showMessageBadgeWhenMutedSetting}
        showServiceNameSetting={showServiceNameSetting}
        showMessageBadgesEvenWhenMuted={showMessageBadgesEvenWhenMuted}
        useHorizontalStyle={useHorizontalStyle}
        groupBorderColor={groupBorderColor}
      />
    );
  }

  reorderGroups = ({
    oldIndex,
    newIndex,
  }: {
    oldIndex: number;
    newIndex: number;
  }): void => {
    const groups: IServiceGroup[] =
      this.props.stores!.settings.all.app.serviceGroups ?? [];
    const visibleIds = this.visibleGroupBlocks().map(block => block.group.id);

    this.props.actions!.settings.update({
      type: 'app',
      data: {
        serviceGroups: reorderVisibleGroups(
          groups,
          visibleIds,
          oldIndex,
          newIndex,
        ),
      },
    });
  };

  visibleGroupBlocks(): ISidebarGroupBlock[] {
    const { services, stores } = this.props;
    const serviceGroups: IServiceGroup[] =
      stores!.settings.all.app.serviceGroups ?? [];

    return groupServicesForSidebar(services, serviceGroups).flatMap(block =>
      block.kind === 'group' && block.services.length > 0
        ? [{ group: block.group, services: block.services }]
        : [],
    );
  }

  render() {
    const { services, stores, useHorizontalStyle } = this.props;
    const serviceGroups: IServiceGroup[] =
      stores!.settings.all.app.serviceGroups ?? [];
    const blocks = groupServicesForSidebar(services, serviceGroups);
    const ungrouped = blocks.find(block => block.kind === 'ungrouped');
    const axis = useHorizontalStyle ? 'x' : 'y';

    return (
      <div className="sidebar__services">
        {ungrouped && ungrouped.services.length > 0
          ? this.renderSortableList('ungrouped', ungrouped.services)
          : null}
        <TabBarGroupList
          groups={this.visibleGroupBlocks()}
          axis={axis}
          showMessageBadgeWhenMutedSetting={
            this.props.showMessageBadgeWhenMutedSetting
          }
          showMessageBadgesEvenWhenMuted={
            this.props.showMessageBadgesEvenWhenMuted
          }
          onSortEnd={this.reorderGroups}
          onToggle={this.toggleGroupCollapsed}
          renderServices={(group, sectionServices) =>
            this.renderSortableList(group.id, sectionServices, group.color)
          }
        />
      </div>
    );
  }
}

export default TabBar;
