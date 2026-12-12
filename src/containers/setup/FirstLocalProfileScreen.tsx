import { ipcRenderer } from 'electron';
import { inject, observer } from 'mobx-react';
import { Component, type ReactElement } from 'react';
import {
  type WrappedComponentProps,
  defineMessages,
  injectIntl,
} from 'react-intl';
import { ThemeProvider } from 'react-jss';
import type { StoresProps } from '../../@types/ferdium-components.types';
import FirstLocalProfile from '../../components/auth/FirstLocalProfile';
import ProfileImportForm, {
  type ProfileImportSelection,
} from '../../components/auth/ProfileImportForm';
import AppLoader from '../../components/ui/AppLoader';
import type { ImportableService } from '../../electron/profileImportTypes';

const messages = defineMessages({
  loading: {
    id: 'localProfile.loading',
    defaultMessage: 'Loading...',
  },
  reading: {
    id: 'localProfile.reading',
    defaultMessage: 'Reading the Ferdium profile...',
  },
  error: {
    id: 'localProfile.importError',
    defaultMessage: 'The Ferdium profile could not be read. Try again.',
  },
});

interface IProps extends Partial<StoresProps>, WrappedComponentProps {}

interface IState {
  step: 'choice' | 'reading' | 'import' | 'working';
  services: ImportableService[];
  error: string | null;
}

@inject('stores')
@observer
class FirstLocalProfileScreen extends Component<IProps, IState> {
  constructor(props: IProps) {
    super(props);
    this.state = {
      step: 'choice',
      services: [],
      error: null,
    };
  }

  startFresh = async (): Promise<void> => {
    this.setState({ step: 'working', error: null });
    try {
      await ipcRenderer.invoke('local-profile:complete');
    } catch {
      this.setState({ step: 'choice' });
    }
  };

  startImport = async (): Promise<void> => {
    this.setState({ step: 'reading', error: null });
    try {
      const services = (await ipcRenderer.invoke(
        'local-profile:inspect',
      )) as ImportableService[];
      this.setState({ step: 'import', services });
    } catch {
      this.setState({ step: 'choice', error: 'read-failed' });
    }
  };

  importSelection = async (
    selection: ProfileImportSelection,
  ): Promise<void> => {
    this.setState({ step: 'working', error: null });
    try {
      await ipcRenderer.invoke('local-profile:import', {
        ...selection,
        merge: false,
      });
    } catch {
      this.setState({ step: 'import' });
    }
  };

  render(): ReactElement {
    const { user, ui } = this.props.stores!;
    const { intl } = this.props;
    const { step, services, error } = this.state;

    let content: ReactElement;
    if (step === 'working' || step === 'reading') {
      content = (
        <div className="local-profile-loading">
          <AppLoader
            theme={ui.theme}
            texts={[
              intl.formatMessage(
                step === 'reading' ? messages.reading : messages.loading,
              ),
            ]}
          />
        </div>
      );
    } else if (step === 'import') {
      content = (
        <div className="local-profile local-profile--import">
          <ProfileImportForm
            services={services}
            allowMerge={false}
            onBack={() => this.setState({ step: 'choice', error: null })}
            onSubmit={this.importSelection}
          />
        </div>
      );
    } else {
      content = (
        <>
          {error && (
            <p className="local-profile__note">
              {intl.formatMessage(messages.error)}
            </p>
          )}
          <FirstLocalProfile
            canImportFromFerdium={user.canImportFromFerdium}
            onImport={this.startImport}
            onStartFresh={this.startFresh}
          />
        </>
      );
    }

    return (
      <ThemeProvider theme={ui.theme}>
        <div className="auth local-profile-screen">{content}</div>
      </ThemeProvider>
    );
  }
}

export default injectIntl(FirstLocalProfileScreen);
