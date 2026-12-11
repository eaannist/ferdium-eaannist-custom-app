import type { HashHistory } from 'history';
import { inject, observer } from 'mobx-react';
import { Component, type ReactElement } from 'react';
import {
  unstable_HistoryRouter as HistoryRouter,
  Route,
  Routes,
} from 'react-router-dom';
import type { StoresProps } from './@types/ferdium-components.types';
import type { Actions } from './actions/lib/actions';
import DownloadManagerScreen from './containers/download-manager/DownloadManagerScreen';
import DownloadManagerWindow from './containers/download-manager/DownloadManagerWindow';
import AppLayoutContainer from './containers/layout/AppLayoutContainer';
import EditServiceScreen from './containers/settings/EditServiceScreen';
import EditSettingsScreen from './containers/settings/EditSettingsScreen';
import RecipesScreen from './containers/settings/RecipesScreen';
import ReleaseNotesScreen from './containers/settings/ReleaseNotesScreen';
import ReleaseNotesWindow from './containers/settings/ReleaseNotesWindow';
import ServiceGroupsScreen from './containers/settings/ServiceGroupsScreen';
import ServicesScreen from './containers/settings/ServicesScreen';
import SettingsWindow from './containers/settings/SettingsWindow';
import SupportFerdiumScreen from './containers/settings/SupportScreen';
import UserDataScreen from './containers/settings/UserDataScreen';
import FirstLocalProfileScreen from './containers/setup/FirstLocalProfileScreen';
import type { RealStores } from './stores';

interface IProps {
  history: HashHistory;
  actions?: Actions;
  stores?: RealStores;
}

@inject('stores', 'actions')
@observer
class FerdiumRoutes extends Component<IProps> {
  render(): ReactElement {
    const { history, stores, actions } = this.props;
    const routeProps: StoresProps = { stores: stores!, actions: actions! };

    return (
      // @ts-expect-error Fix me
      <HistoryRouter history={history}>
        <Routes>
          <Route
            path="/setup/local-profile"
            element={<FirstLocalProfileScreen {...routeProps} />}
          />

          <Route path="/" element={<AppLayoutContainer {...routeProps} />}>
            <Route
              path="/releasenotes"
              element={<ReleaseNotesWindow {...this.props} />}
            >
              <Route
                path="/releasenotes"
                // @ts-expect-error Fix me
                element={<ReleaseNotesScreen {...this.props} />}
              />
            </Route>
            <Route
              path="/downloadmanager"
              element={<DownloadManagerWindow {...this.props} />}
            >
              <Route
                path="/downloadmanager"
                element={<DownloadManagerScreen {...this.props} />}
              />
            </Route>
            <Route
              path="/settings"
              element={<SettingsWindow {...this.props} />}
            >
              <Route
                path="/settings/recipes"
                element={<RecipesScreen {...this.props} />}
              />
              <Route
                path="/settings/recipes/:filter"
                element={<RecipesScreen {...this.props} />}
              />
              <Route
                path="/settings/services"
                // @ts-expect-error Fix me
                element={<ServicesScreen {...this.props} />}
              />
              <Route
                path="/settings/groups"
                // @ts-expect-error Fix me
                element={<ServiceGroupsScreen {...this.props} />}
              />
              <Route
                path="/settings/services/:action/:id"
                element={<EditServiceScreen {...this.props} />}
              />
              <Route
                path="/settings/app"
                // @ts-expect-error Fix me
                element={<EditSettingsScreen {...this.props} />}
              />
              <Route
                path="/settings/user-data"
                element={<UserDataScreen {...this.props} />}
              />
              <Route
                path="/settings/support"
                // @ts-expect-error Fix me
                element={<SupportFerdiumScreen {...this.props} />}
              />
              <Route
                path="/settings/releasenotes"
                // @ts-expect-error Fix me
                element={<ReleaseNotesScreen {...this.props} />}
              />
            </Route>
          </Route>
        </Routes>
      </HistoryRouter>
    );
  }
}

export default FerdiumRoutes;
