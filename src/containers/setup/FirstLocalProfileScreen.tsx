import { ipcRenderer } from 'electron';
import { inject, observer } from 'mobx-react';
import { Component, type ReactElement } from 'react';
import { ThemeProvider } from 'react-jss';
import type { StoresProps } from '../../@types/ferdium-components.types';
import FirstLocalProfile from '../../components/auth/FirstLocalProfile';

interface IProps extends Partial<StoresProps> {}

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
    await ipcRenderer.invoke('local-profile:complete', mode);
  };

  render(): ReactElement {
    const { user, ui } = this.props.stores!;

    return (
      <ThemeProvider theme={ui.theme}>
        <div className="auth local-profile-screen">
          <FirstLocalProfile
            canImportFromFerdium={user.canImportFromFerdium}
            isWorking={this.state.isWorking}
            onImport={() => this.complete('import')}
            onStartFresh={() => this.complete('fresh')}
          />
        </div>
      </ThemeProvider>
    );
  }
}

export default FirstLocalProfileScreen;
