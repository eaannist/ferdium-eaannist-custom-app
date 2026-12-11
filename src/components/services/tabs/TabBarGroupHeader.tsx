import { mdiChevronDown, mdiChevronRight } from '@mdi/js';
import { observer } from 'mobx-react';
import { Component, type ReactElement } from 'react';
import type { IServiceGroup } from '../../../config';
import Icon from '../../ui/icon';

interface IProps {
  group: IServiceGroup;
  unreadCount: number;
  onToggle: (groupId: string) => void;
}

@observer
class TabBarGroupHeader extends Component<IProps> {
  render(): ReactElement {
    const { group, unreadCount, onToggle } = this.props;

    return (
      <button
        type="button"
        className="tab-group-header"
        onClick={() => onToggle(group.id)}
      >
        <Icon
          icon={group.collapsed ? mdiChevronRight : mdiChevronDown}
          className="tab-group-header__chevron"
        />
        <span
          className="tab-group-header__color"
          style={{ backgroundColor: group.color }}
        />
        <span className="tab-group-header__name">{group.name}</span>
        {unreadCount > 0 ? (
          <span className="tab-group-header__unread">{unreadCount}</span>
        ) : null}
      </button>
    );
  }
}

export default TabBarGroupHeader;
