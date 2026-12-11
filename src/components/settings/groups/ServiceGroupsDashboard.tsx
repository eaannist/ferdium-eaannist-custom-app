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
  emptyGroups: {
    id: 'settings.groups.emptyGroups',
    defaultMessage: 'No groups yet. Add one to organize services in the sidebar.',
  },
  deleteGroupHint: {
    id: 'settings.groups.deleteGroupHint',
    defaultMessage: 'Services in this group stay installed; only the group assignment is cleared.',
  },
});

interface IState {
  selectedGroupId: string | null;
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
    };
  }

  get serviceGroups(): IServiceGroup[] {
    return this.props.stores.settings.all.app.serviceGroups ?? [];
  }

  get sortedGroups(): IServiceGroup[] {
    return [...this.serviceGroups].sort((a, b) => a.order - b.order);
  }

  get selectedGroup(): IServiceGroup | undefined {
    const groups = this.sortedGroups;
    const { selectedGroupId } = this.state;
    const knownId =
      selectedGroupId && groups.some(group => group.id === selectedGroupId)
        ? selectedGroupId
        : groups[0]?.id;
    return groups.find(group => group.id === knownId);
  }

  saveGroups(groups: IServiceGroup[]): void {
    this.props.actions.settings.update({
      type: 'app',
      data: { serviceGroups: groups },
    });
  }

  selectGroup = (groupId: string): void => {
    this.setState({ selectedGroupId: groupId });
  };

  addGroup = (): void => {
    const groups = [...this.serviceGroups];
    const id = uuidV4();
    groups.push({
      id,
      name: 'New group',
      color: SERVICE_GROUP_COLORS[0],
      collapsed: false,
      order: groups.length,
    });
    this.saveGroups(groups);
    this.setState({ selectedGroupId: id });
  };

  updateGroup(groupId: string, patch: Partial<IServiceGroup>): void {
    const groups = this.serviceGroups.map(group =>
      group.id === groupId ? { ...group, ...patch } : group,
    );
    this.saveGroups(groups);
  }

  deleteGroup = (groupId: string): void => {
    const { actions, stores } = this.props;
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
    });
  };

  onNameChange =
    (groupId: string) =>
    (event: ChangeEvent<HTMLInputElement>): void => {
      this.updateGroup(groupId, { name: event.target.value });
    };

  onHexColorChange =
    (groupId: string) =>
    (event: ChangeEvent<HTMLInputElement>): void => {
      const color = event.target.value.trim();
      if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color)) {
        this.updateGroup(groupId, { color });
      }
    };

  render(): ReactElement {
    const { intl } = this.props;
    const groups = this.sortedGroups;
    const selected = this.selectedGroup;

    return (
      <div className="settings__main">
        <div className="settings__header">
          <H1>{intl.formatMessage(messages.headline)}</H1>
        </div>
        <div className="settings__body">
          <div className="service-groups-page">
            <div className="service-groups-toolbar">
              <Button
                label={intl.formatMessage(messages.addGroup)}
                onClick={this.addGroup}
              />
            </div>

            {groups.length === 0 ? (
              <p className="settings__help">
                {intl.formatMessage(messages.emptyGroups)}
              </p>
            ) : (
              <div className="service-groups-layout">
                <ul className="service-groups-list">
                  {groups.map(group => (
                    <li key={group.id}>
                      <button
                        type="button"
                        className={classnames('service-groups-list__item', {
                          'is-selected':
                            selected?.id === group.id ||
                            (!selected && groups[0]?.id === group.id),
                        })}
                        onClick={() => this.selectGroup(group.id)}
                      >
                        <span
                          className="service-groups-list__color"
                          style={{ backgroundColor: group.color }}
                        />
                        <span className="service-groups-list__label">
                          {group.name}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                {selected ? (
                  <div className="service-groups-editor">
                    <label
                      className="franz-form__label"
                      htmlFor={`group-name-${selected.id}`}
                    >
                      {intl.formatMessage(messages.groupName)}
                    </label>
                    <input
                      id={`group-name-${selected.id}`}
                      className="franz-form__field"
                      type="text"
                      value={selected.name}
                      onChange={this.onNameChange(selected.id)}
                    />
                    <div className="service-group-color-picker service-groups-editor__colors">
                      {SERVICE_GROUP_COLORS.map(color => (
                        <button
                          key={color}
                          type="button"
                          className={
                            selected.color === color
                              ? 'service-group-color-picker__swatch is-selected'
                              : 'service-group-color-picker__swatch'
                          }
                          style={{ backgroundColor: color }}
                          aria-label={color}
                          onClick={() =>
                            this.updateGroup(selected.id, { color })
                          }
                        />
                      ))}
                    </div>
                    <label
                      className="franz-form__label"
                      htmlFor={`group-hex-${selected.id}`}
                    >
                      {intl.formatMessage(messages.groupColor)}
                    </label>
                    <input
                      id={`group-hex-${selected.id}`}
                      className="franz-form__field service-groups-editor__hex"
                      type="text"
                      value={selected.color}
                      onChange={this.onHexColorChange(selected.id)}
                      spellCheck={false}
                    />
                    <div className="service-groups-editor__actions">
                      <p className="settings__help">
                        {intl.formatMessage(messages.deleteGroupHint)}
                      </p>
                      <Button
                        buttonType="danger"
                        label={intl.formatMessage(messages.deleteGroup)}
                        onClick={() => this.deleteGroup(selected.id)}
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default injectIntl(ServiceGroupsDashboard);
