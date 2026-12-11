import { inject } from 'mobx-react';
import { Component, type ReactElement } from 'react';
import type { StoresProps } from '../../@types/ferdium-components.types';
import ServiceGroupsDashboard from '../../components/settings/groups/ServiceGroupsDashboard';
import ErrorBoundary from '../../components/util/ErrorBoundary';

@inject('stores', 'actions')
class ServiceGroupsScreen extends Component<StoresProps> {
  render(): ReactElement {
    return (
      <ErrorBoundary>
        <ServiceGroupsDashboard {...this.props} />
      </ErrorBoundary>
    );
  }
}

export default ServiceGroupsScreen;
