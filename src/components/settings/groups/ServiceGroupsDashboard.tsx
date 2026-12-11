import { inject, observer } from 'mobx-react';
import { Component, type ChangeEvent, type ReactElement } from 'react';
import {
  type WrappedComponentProps,
  defineMessages,
  injectIntl,
} from 'react-intl';
import { v4 as uuidV4 } from 'uuid';
import type { StoresProps } from '../../../@types/ferdium-components.types';
import { type IServiceGroup, SERVICE_GROUP_COLORS } from '../../../config';
import { H2 } from '../../ui/headline';
import Button from '../../ui/button';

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
});

@inject('stores', 'actions')
@observer
class ServiceGroupsDashboard extends Component<
  StoresProps & WrappedComponentProps
> {
  get serviceGroups(): IServiceGroup[] {
    return this.props.stores.settings.all.app.serviceGroups ?? [];
  }

  saveGroups(groups: IServiceGroup[]): void {
    this.props.actions.settings.update({
      type: 'app',
      data: { serviceGroups: groups },
    });
  }

  addGroup = (): void => {
    const groups = [...this.serviceGroups];
    groups.push({
      id: uuidV4(),
      name: 'New group',
      color: SERVICE_GROUP_COLORS[0],
      collapsed: false,
      order: groups.length,
    });
    this.saveGroups(groups);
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
  };

  onNameChange =
    (groupId: string) =>
    (event: ChangeEvent<HTMLInputElement>): void => {
      this.updateGroup(groupId, { name: event.target.value });
    };

  render(): ReactElement {
    const { intl } = this.props;
    const groups = [...this.serviceGroups].sort((a, b) => a.order - b.order);

    return (
      <div className="settings__main">
        <H2 className="settings__section_header">
          {intl.formatMessage(messages.headline)}
        </H2>
        <Button
          label={intl.formatMessage(messages.addGroup)}
          onClick={this.addGroup}
        />
        {groups.map(group => (
          <div key={group.id} className="settings__settings-group">
            <label className="franz-form__label" htmlFor={`group-name-${group.id}`}>
              {intl.formatMessage(messages.groupName)}
            </label>
            <input
              id={`group-name-${group.id}`}
              className="franz-form__field"
              type="text"
              value={group.name}
              onChange={this.onNameChange(group.id)}
            />
            <div className="service-group-color-picker">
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
                  onClick={() => this.updateGroup(group.id, { color })}
                />
              ))}
            </div>
            <Button
              buttonType="danger"
              label={intl.formatMessage(messages.deleteGroup)}
              onClick={() => this.deleteGroup(group.id)}
            />
          </div>
        ))}
      </div>
    );
  }
}

export default injectIntl(ServiceGroupsDashboard);
