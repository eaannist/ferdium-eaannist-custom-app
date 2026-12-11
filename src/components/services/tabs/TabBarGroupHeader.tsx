import { observer } from 'mobx-react';
import { Component, type ReactElement } from 'react';
import type { IServiceGroup } from '../../../config';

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
      <div className="tab-group-header">
        <span
          className="tab-group-header__color"
          style={{ backgroundColor: group.color }}
          aria-hidden
        />
        <button
          type="button"
          className="tab-group-header__name"
          aria-expanded={!group.collapsed}
          onClick={() => onToggle(group.id)}
        >
          {group.name}
        </button>
        {unreadCount > 0 ? (
          <span className="tab-group-header__unread">{unreadCount}</span>
        ) : null}
      </div>
    );
  }
}

export default TabBarGroupHeader;
