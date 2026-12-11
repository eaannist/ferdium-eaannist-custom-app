import { inject, observer } from 'mobx-react';
import { Component, type ReactElement } from 'react';
import { ThemeProvider } from 'react-jss';
import { Outlet } from 'react-router-dom';

import { ThemeProvider as MUIThemeProvider } from '@mui/material/styles';
import type { StoresProps } from '../../@types/ferdium-components.types';
import AppLayout from '../../components/layout/AppLayout';
import Sidebar from '../../components/layout/Sidebar';
import Services from '../../components/services/content/Services';
import AppLoader from '../../components/ui/AppLoader';

interface IProps extends StoresProps {}

@inject('stores', 'actions')
@observer
class AppLayoutContainer extends Component<IProps> {
  render(): ReactElement {
    const { app, features, services, ui, settings, requests, user, router } =
      this.props.stores;

    /* HOTFIX for:
      [mobx] Encountered an uncaught exception that was thrown by a reaction or observer component, in: 'Reaction[bound ]' TypeError: Cannot read properties of null (reading 'push')
      at RouterStore.push (store.js:25)
      at UserStore._requireAuthenticatedUser
    */
    if (!user.isLoggedIn) {
      router.push('/auth/welcome');
    }

    const {
      setActive,
      setWebviewReference,
      detachService,
      reorder,
      reload,
      toggleNotifications,
      toggleAudio,
      toggleDarkMode,
      deleteService,
      updateService,
      clearCache,
    } = this.props.actions.service;

    const { retryRequiredRequests } = this.props.actions.requests;

    const { installUpdate, toggleMuteApp, toggleCollapseMenu } =
      this.props.actions.app;

    const { openSettings, closeSettings, openDownloads } =
      this.props.actions.ui;

    const isLoadingFeatures =
      features.featuresRequest.isExecuting &&
      !features.featuresRequest.wasExecuted;

    const isLoadingServices =
      services.allServicesRequest.isExecuting &&
      services.allServicesRequest.isExecutingFirstTime;

    const isLoadingSettings = !settings.loaded;

    if (isLoadingSettings || isLoadingFeatures || isLoadingServices) {
      return (
        <ThemeProvider theme={ui.theme}>
          <AppLoader theme={ui.theme} />
        </ThemeProvider>
      );
    }

    const sidebar = (
      <Sidebar
        services={services.allDisplayed}
        setActive={setActive}
        isAppMuted={settings.app.isAppMuted}
        isMenuCollapsed={settings.app.isMenuCollapsed}
        openSettings={openSettings}
        openDownloads={openDownloads}
        closeSettings={closeSettings}
        reorder={reorder}
        reload={reload}
        toggleNotifications={toggleNotifications}
        toggleAudio={toggleAudio}
        toggleDarkMode={toggleDarkMode}
        deleteService={deleteService}
        updateService={updateService}
        clearCache={clearCache}
        toggleMuteApp={toggleMuteApp}
        toggleCollapseMenu={toggleCollapseMenu}
        showServicesUpdatedInfoBar={ui.showServicesUpdatedInfoBar}
        showMessageBadgeWhenMutedSetting={
          settings.app.showMessageBadgeWhenMuted
        }
        showServiceNameSetting={settings.app.showServiceName}
        showMessageBadgesEvenWhenMuted={ui.showMessageBadgesEvenWhenMuted}
        isTodosServiceActive={services.isTodosServiceActive || false}
      />
    );

    const servicesContainer = (
      <Services
        services={services.allDisplayedUnordered}
        setWebviewReference={setWebviewReference}
        detachService={detachService}
        reload={reload}
        openSettings={openSettings}
        update={updateService}
        userHasCompletedSignup={user.hasCompletedSignup}
        isSpellcheckerEnabled={settings.app.enableSpellchecking}
      />
    );

    return (
      <MUIThemeProvider theme={ui.muiTheme}>
        <ThemeProvider theme={ui.theme}>
          <AppLayout
            settings={settings}
            isFullScreen={app.isFullScreen}
            showServicesUpdatedInfoBar={ui.showServicesUpdatedInfoBar}
            appUpdateIsDownloaded={
              app.updateStatus === app.updateStatusTypes.DOWNLOADED
            }
            authRequestFailed={app.authRequestFailed}
            sidebar={sidebar}
            services={servicesContainer}
            installAppUpdate={installUpdate}
            showRequiredRequestsError={requests.showRequiredRequestsError}
            areRequiredRequestsSuccessful={
              requests.areRequiredRequestsSuccessful
            }
            retryRequiredRequests={retryRequiredRequests}
            areRequiredRequestsLoading={requests.areRequiredRequestsLoading}
            updateVersion={app.updateVersion}
            isUpdateAvailable={
              app.updateStatus === app.updateStatusTypes.AVAILABLE
            }
          >
            <Outlet />
          </AppLayout>
        </ThemeProvider>
      </MUIThemeProvider>
    );
  }
}

export default AppLayoutContainer;
