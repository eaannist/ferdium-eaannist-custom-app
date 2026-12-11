import { observer } from 'mobx-react';
import { Component, type ReactNode } from 'react';
import {
  SortableContainer,
  SortableElement,
  SortableHandle,
} from 'react-sortable-hoc';

import type { IServiceGroup } from '../../../config';
import type Service from '../../../models/Service';
import TabBarGroupHeader from './TabBarGroupHeader';

export interface ISidebarGroupBlock {
  group: IServiceGroup;
  services: Service[];
}

interface IProps {
  groups: ISidebarGroupBlock[];
  axis: 'x' | 'y';
  showMessageBadgeWhenMutedSetting: boolean;
  showMessageBadgesEvenWhenMuted: boolean;
  onToggle: (groupId: string) => void;
  renderServices: (group: IServiceGroup, services: Service[]) => ReactNode;
}

function groupUnreadCount(
  services: Service[],
  showMessageBadgeWhenMutedSetting: boolean,
  showMessageBadgesEvenWhenMuted: boolean,
): number {
  if (!showMessageBadgesEvenWhenMuted) {
    return 0;
  }

  let total = 0;

  for (const service of services) {
    const counts =
      service.isBadgeEnabled &&
      (showMessageBadgeWhenMutedSetting || service.isNotificationEnabled);

    if (counts) {
      total += service.unreadDirectMessageCount;
    }
  }

  return total;
}

const GroupDragHandle: any = SortableHandle(
  ({
    group,
    unreadCount,
    onToggle,
  }: {
    group: IServiceGroup;
    unreadCount: number;
    onToggle: (groupId: string) => void;
  }) => (
    <TabBarGroupHeader
      group={group}
      unreadCount={unreadCount}
      onToggle={onToggle}
    />
  ),
);

const SortableGroup: any = SortableElement(
  ({
    block,
    showMessageBadgeWhenMutedSetting,
    showMessageBadgesEvenWhenMuted,
    onToggle,
    renderServices,
  }: {
    block: ISidebarGroupBlock;
    showMessageBadgeWhenMutedSetting: boolean;
    showMessageBadgesEvenWhenMuted: boolean;
    onToggle: (groupId: string) => void;
    renderServices: (group: IServiceGroup, services: Service[]) => ReactNode;
  }) => (
    <div className="tab-group">
      <GroupDragHandle
        group={block.group}
        unreadCount={groupUnreadCount(
          block.services,
          showMessageBadgeWhenMutedSetting,
          showMessageBadgesEvenWhenMuted,
        )}
        onToggle={onToggle}
      />
      {block.group.collapsed
        ? null
        : renderServices(block.group, block.services)}
    </div>
  ),
);

const SortableGroupList: any = SortableContainer(
  ({
    groups,
    showMessageBadgeWhenMutedSetting,
    showMessageBadgesEvenWhenMuted,
    onToggle,
    renderServices,
  }: IProps) => (
    <div className="tab-groups">
      {groups.map((block, index) => (
        <SortableGroup
          key={block.group.id}
          index={index}
          block={block}
          showMessageBadgeWhenMutedSetting={showMessageBadgeWhenMutedSetting}
          showMessageBadgesEvenWhenMuted={showMessageBadgesEvenWhenMuted}
          onToggle={onToggle}
          renderServices={renderServices}
        />
      ))}
    </div>
  ),
);

@observer
class TabBarGroupList extends Component<
  IProps & {
    onSortEnd: (sort: { oldIndex: number; newIndex: number }) => void;
  }
> {
  private suppressToggle = false;

  handleSortStart = (): void => {
    this.suppressToggle = true;
  };

  handleSortEnd = (sort: { oldIndex: number; newIndex: number }): void => {
    this.props.onSortEnd(sort);
    window.setTimeout(() => {
      this.suppressToggle = false;
    }, 0);
  };

  handleToggle = (groupId: string): void => {
    if (this.suppressToggle) {
      return;
    }

    this.props.onToggle(groupId);
  };

  render(): ReactNode {
    const {
      groups,
      axis,
      showMessageBadgeWhenMutedSetting,
      showMessageBadgesEvenWhenMuted,
      renderServices,
    } = this.props;

    if (groups.length === 0) {
      return null;
    }

    return (
      <SortableGroupList
        groups={groups}
        axis={axis}
        showMessageBadgeWhenMutedSetting={showMessageBadgeWhenMutedSetting}
        showMessageBadgesEvenWhenMuted={showMessageBadgesEvenWhenMuted}
        onSortStart={this.handleSortStart}
        onSortEnd={this.handleSortEnd}
        onToggle={this.handleToggle}
        renderServices={renderServices}
        useDragHandle
        distance={8}
        lockAxis={axis}
        helperClass="is-reordering"
        helperContainer={() => document.body}
      />
    );
  }
}

export default TabBarGroupList;
