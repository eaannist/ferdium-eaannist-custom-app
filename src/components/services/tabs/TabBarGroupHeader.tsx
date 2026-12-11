import { observer } from 'mobx-react';
import {
  Component,
  type KeyboardEvent,
  type ReactElement,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { IServiceGroup } from '../../../config';

interface IProps {
  group: IServiceGroup;
  unreadCount: number;
  onToggle: (groupId: string) => void;
}

const CLICK_SLOP_PX = 8;

@observer
class TabBarGroupHeader extends Component<IProps> {
  private pointerStartX = 0;

  private pointerStartY = 0;

  private pointerArmed = false;

  toggle = (): void => {
    this.props.onToggle(this.props.group.id);
  };

  onPointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) {
      return;
    }

    this.pointerArmed = true;
    this.pointerStartX = event.clientX;
    this.pointerStartY = event.clientY;
  };

  onPointerUp = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (!this.pointerArmed || event.button !== 0) {
      return;
    }

    this.pointerArmed = false;
    const movedX = Math.abs(event.clientX - this.pointerStartX);
    const movedY = Math.abs(event.clientY - this.pointerStartY);

    if (movedX < CLICK_SLOP_PX && movedY < CLICK_SLOP_PX) {
      this.toggle();
    }
  };

  onPointerCancel = (): void => {
    this.pointerArmed = false;
  };

  onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }

    event.preventDefault();
    this.toggle();
  };

  render(): ReactElement {
    const { group, unreadCount } = this.props;
    const showUnread = group.collapsed && unreadCount > 0;

    return (
      <div
        className={`tab-group-header tab-group-header--draggable${
          showUnread ? ' tab-group-header--unread' : ''
        }`}
        style={{ borderLeftColor: group.color }}
        role="button"
        tabIndex={0}
        aria-expanded={!group.collapsed}
        onPointerDown={this.onPointerDown}
        onPointerUp={this.onPointerUp}
        onPointerCancel={this.onPointerCancel}
        onKeyDown={this.onKeyDown}
      >
        <span className="tab-group-header__name" style={{ color: group.color }}>
          {group.name}
        </span>
        {showUnread ? (
          <span className="tab-group-header__unread">{unreadCount}</span>
        ) : null}
      </div>
    );
  }
}

export default TabBarGroupHeader;
