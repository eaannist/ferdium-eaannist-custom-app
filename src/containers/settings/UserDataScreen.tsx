import { ipcRenderer } from 'electron';
import { inject, observer } from 'mobx-react';
import { Component, type ReactElement } from 'react';
import { runInAction } from 'mobx';
import type { StoresProps } from '../../@types/ferdium-components.types';
import UserDataPanel from '../../components/settings/userData/UserDataPanel';
import ErrorBoundary from '../../components/util/ErrorBoundary';

interface IProps extends Partial<StoresProps> {}

interface IState {
  isWorking: boolean;
}

@inject('stores')
@observer
class UserDataScreen extends Component<IProps, IState> {
  constructor(props: IProps) {
    super(props);
    this.state = {
      isWorking: false,
    };
  }

  componentDidMount(): void {
    ipcRenderer
      .invoke('local-profile:get-state')
      .then((state: { canImportFromFerdium: boolean }) => {
        runInAction(() => {
          this.props.stores!.user.canImportFromFerdium =
            state.canImportFromFerdium;
        });
      })
      .catch(() => undefined);
  }

  importSessions = async (): Promise<void> => {
    this.setState({ isWorking: true });
    await ipcRenderer.invoke('local-profile:import-sessions');
  };

  render(): ReactElement {
    const { user } = this.props.stores!;

    return (
      <ErrorBoundary>
        <UserDataPanel
          canImportFromFerdium={user.canImportFromFerdium}
          isWorking={this.state.isWorking}
          onImportSessions={this.importSessions}
        />
      </ErrorBoundary>
    );
  }
}

export default UserDataScreen;