import classnames from 'classnames';
import { inject, observer } from 'mobx-react';
import { type ChangeEvent, Component, type ReactElement } from 'react';
import {
  type WrappedComponentProps,
  defineMessages,
  injectIntl,
} from 'react-intl';
import { v4 as uuidV4 } from 'uuid';
import type { StoresProps } from '../../../@types/ferdium-components.types';
import { type IServiceGroup, SERVICE_GROUP_COLORS } from '../../../config';
import Button from '../../ui/button';
import { H1 } from '../../ui/headline';

const DRAFT_GROUP_ID = '__service-group-draft__';

const messages = defineMessages({
  headline: {
    id: 'settings.groups.headline',
    defaultMessage: 'Service groups',
  },
  addGroup: {
    id: 'settings.groups.addGroup',
    defaultMessage: 'Add group',
  },
  deleteGroup: {
    id: 'settings.groups.deleteGroup',
    defaultMessage: 'Delete',
  },
  groupName: {
    id: 'settings.groups.groupName',
    defaultMessage: 'Group name',
  },
  groupColor: {
    id: 'settings.groups.groupColor',
    defaultMessage: 'Group color (hex)',
  },
  deleteGroupHint: {
    id: 'settings.groups.deleteGroupHint',
    defaultMessage:
      'Services in this group stay installed; only the group assignment is cleared.',
  },
});

interface IState {
  selectedGroupId: string | null;
  draftGroup: IServiceGroup | null;
}

@inject('stores', 'actions')
@observer
class ServiceGroupsDashboard extends Component<
  StoresProps & WrappedComponentProps,
  IState
> {
  constructor(props: StoresProps & WrappedComponentProps) {
    super(props);
    this.state = {
      selectedGroupId: null,
      draftGroup: null,
    };
  }

  get serviceGroups(): IServiceGroup[] {
    return this.props.stores.settings.all.app.serviceGroups ?? [];
  }

  get sortedGroups(): IServiceGroup[] {
    return [...this.serviceGroups].sort((a, b) => a.order - b.order);
  }

  get isDraftSelected(): boolean {
    return this.state.selectedGroupId === DRAFT_GROUP_ID;
  }

  get editorGroup(): IServiceGroup | undefined {
    if (this.isDraftSelected && this.state.draftGroup) {
      return this.state.draftGroup;
    }

    const groups = this.sortedGroups;
    const { selectedGroupId } = this.state;
    const knownId =
      selectedGroupId && groups.some(group => group.id === selectedGroupId)
        ? selectedGroupId
        : groups[0]?.id;
    return groups.find(group => group.id === knownId);
  }

  toPlainGroups(groups: IServiceGroup[]): IServiceGroup[] {
    return groups.map(group => ({
      id: String(group.id),
      name: String(group.name),
      color: String(group.color),
      collapsed: Boolean(group.collapsed),
      order: Number(group.order),
    }));
  }

  saveGroups(groups: IServiceGroup[]): void {
    this.props.actions.settings.update({
      type: 'app',
      data: { serviceGroups: this.toPlainGroups(groups) },
    });
  }

  selectGroup = (groupId: string): void => {
    this.setState({
      selectedGroupId: groupId,
      draftGroup: null,
    });
  };

  startDraftGroup = (): void => {
    this.setState({
      draftGroup: {
        id: uuidV4(),
        name: '',
        color: SERVICE_GROUP_COLORS[0],
        collapsed: false,
        order: this.serviceGroups.length,
      },
      selectedGroupId: DRAFT_GROUP_ID,
    });
  };

  persistDraftIfNeeded(next: IServiceGroup): void {
    const exists = this.serviceGroups.some(group => group.id === next.id);
    const stored = {
      ...next,
      name: next.name.trim() || 'New group',
    };

    if (!exists) {
      this.saveGroups([...this.serviceGroups, stored]);
      return;
    }

    this.saveGroups(
      this.serviceGroups.map(group =>
        group.id === stored.id ? stored : group,
      ),
    );
  }

  applyGroupEdit(groupId: string, patch: Partial<IServiceGroup>): void {
    if (groupId === DRAFT_GROUP_ID) {
      this.setState(prev => {
        const draft = { ...prev.draftGroup!, ...patch };
        this.persistDraftIfNeeded(draft);
        return { draftGroup: draft };
      });
      return;
    }

    const groups = this.serviceGroups.map(group =>
      group.id === groupId ? { ...group, ...patch } : group,
    );
    this.saveGroups(groups);
  }

  deleteGroup = (groupId: string): void => {
    const { actions, stores } = this.props;

    if (groupId === DRAFT_GROUP_ID) {
      const draftId = this.state.draftGroup?.id;
      if (draftId && this.serviceGroups.some(group => group.id === draftId)) {
        this.saveGroups(
          this.serviceGroups.filter(group => group.id !== draftId),
        );
      }
      this.setState({
        draftGroup: null,
        selectedGroupId: this.sortedGroups[0]?.id ?? null,
      });
      return;
    }

    const groups = this.serviceGroups
      .filter(group => group.id !== groupId)
      .map((group, index) => ({ ...group, order: index }));

    this.saveGroups(groups);

    for (const service of stores.services.all) {
      if (service.groupId === groupId) {
        actions.service.updateService({
          serviceId: service.id,
          serviceData: { groupId: '' },
          redirect: false,
        });
      }
    }

    this.setState({
      selectedGroupId: groups[0]?.id ?? null,
      draftGroup: null,
    });
  };

  onNameChange =
    (groupId: string) =>
    (event: ChangeEvent<HTMLInputElement>): void => {
      this.applyGroupEdit(groupId, { name: event.target.value });
    };

  onHexColorChange =
    (groupId: string) =>
    (event: ChangeEvent<HTMLInputElement>): void => {
      const color = event.target.value.trim();
      if (/^#([\dA-Fa-f]{3}|[\dA-Fa-f]{6})$/.test(color)) {
        this.applyGroupEdit(groupId, { color });
      }
    };

  renderEditor(group: IServiceGroup): ReactElement {
    const { intl } = this.props;
    const isDraft = this.isDraftSelected;

    return (
      <div className="service-groups-editor">
        <label className="franz-form__label" htmlFor={`group-name-${group.id}`}>
          {intl.formatMessage(messages.groupName)}
        </label>
        <input
          id={`group-name-${group.id}`}
          className="franz-form__field"
          type="text"
          value={isDraft ? (this.state.draftGroup?.name ?? '') : group.name}
          onChange={this.onNameChange(isDraft ? DRAFT_GROUP_ID : group.id)}
        />
        <div className="service-group-color-picker service-groups-editor__colors">
          {SERVICE_GROUP_COLORS.map(color => (
            <button
              key={color}
              type="button"
              className={
                group.color === color
                  ? 'service-group-color-picker__swatch is-selected'
                  : 'service-group-color-picker__swatch'
              }
              style={{ backgroundColor: color }}
              aria-label={color}
              onClick={() =>
                this.applyGroupEdit(isDraft ? DRAFT_GROUP_ID : group.id, {
                  color,
                })
              }
            />
          ))}
        </div>
        <label className="franz-form__label" htmlFor={`group-hex-${group.id}`}>
          {intl.formatMessage(messages.groupColor)}
        </label>
        <input
          id={`group-hex-${group.id}`}
          className="franz-form__field service-groups-editor__hex"
          type="text"
          value={group.color}
          onChange={this.onHexColorChange(isDraft ? DRAFT_GROUP_ID : group.id)}
          spellCheck={false}
        />
        {isDraft ? null : (
          <div className="service-groups-editor__actions">
            <p className="settings__help">
              {intl.formatMessage(messages.deleteGroupHint)}
            </p>
            <Button
              buttonType="danger"
              label={intl.formatMessage(messages.deleteGroup)}
              onClick={() => this.deleteGroup(group.id)}
            />
          </div>
        )}
      </div>
    );
  }

  render(): ReactElement {
    const { intl } = this.props;
    const groups = this.sortedGroups;
    const { editorGroup } = this;
    const showEditor = Boolean(editorGroup);

    return (
      <div className="settings__main">
        <div className="settings__header">
          <H1>{intl.formatMessage(messages.headline)}</H1>
        </div>
        <div className="settings__body">
          <div className="service-groups-page">
            <div className="service-groups-layout">
              <ul className="service-groups-list">
                <li>
                  <button
                    type="button"
                    className={classnames(
                      'service-groups-list__item',
                      'service-groups-list__item--add',
                      { 'is-selected': this.isDraftSelected },
                    )}
                    onClick={this.startDraftGroup}
                  >
                    {intl.formatMessage(messages.addGroup)}
                  </button>
                </li>
                {groups.map(group => (
                  <li key={group.id}>
                    <button
                      type="button"
                      className={classnames('service-groups-list__item', {
                        'is-selected':
                          !this.isDraftSelected && editorGroup?.id === group.id,
                      })}
                      onClick={() => this.selectGroup(group.id)}
                    >
                      <span
                        className="service-groups-list__label"
                        style={{ color: group.color }}
                      >
                        {group.name}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {showEditor && editorGroup
                ? this.renderEditor(editorGroup)
                : null}
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default injectIntl(ServiceGroupsDashboard);
