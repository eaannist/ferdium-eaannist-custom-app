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
import AppLoader from '../../components/ui/AppLoader';

const messages = defineMessages({
  loading: {
    id: 'localProfile.loading',
    defaultMessage: 'Loading...',
  },
});

interface IProps extends Partial<StoresProps>, WrappedComponentProps {}

interface IState {
  isWorking: boolean;
}

@inject('stores')
@observer
class FirstLocalProfileScreen extends Component<IProps, IState> {
  constructor(props: IProps) {
    super(props);
    this.state = {
      isWorking: false,
    };
  }

  complete = async (mode: 'import' | 'fresh'): Promise<void> => {
    this.setState({ isWorking: true });
    try {
      await ipcRenderer.invoke('local-profile:complete', mode);
    } catch {
      this.setState({ isWorking: false });
    }
  };

  render(): ReactElement {
    const { user, ui } = this.props.stores!;
    const { intl } = this.props;

    return (
      <ThemeProvider theme={ui.theme}>
        <div className="auth local-profile-screen">
          {this.state.isWorking ? (
            <div className="local-profile-loading">
              <AppLoader
                theme={ui.theme}
                texts={[intl.formatMessage(messages.loading)]}
              />
            </div>
          ) : (
            <FirstLocalProfile
              canImportFromFerdium={user.canImportFromFerdium}
              onImport={() => this.complete('import')}
              onStartFresh={() => this.complete('fresh')}
            />
          )}
        </div>
      </ThemeProvider>
    );
  }
}

export default injectIntl(FirstLocalProfileScreen);
