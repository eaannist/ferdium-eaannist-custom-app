import { ipcRenderer } from 'electron';
import { runInAction } from 'mobx';
import { inject, observer } from 'mobx-react';
import { Component, type ReactElement } from 'react';
import type { StoresProps } from '../../@types/ferdium-components.types';
import type { ProfileImportSelection } from '../../components/auth/ProfileImportForm';
import UserDataPanel from '../../components/settings/userData/UserDataPanel';
import ErrorBoundary from '../../components/util/ErrorBoundary';
import type { ImportableService } from '../../electron/profileImportTypes';

interface IProps extends Partial<StoresProps> {}

interface IState {
  step: 'home' | 'reading' | 'import';
  confirmWipe: boolean;
  services: ImportableService[];
  error: string | null;
}

@inject('stores')
@observer
class UserDataScreen extends Component<IProps, IState> {
  constructor(props: IProps) {
    super(props);
    this.state = {
      step: 'home',
      confirmWipe: false,
      services: [],
      error: null,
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
      .catch(() => {});
  }

  startImport = async (): Promise<void> => {
    this.setState({ step: 'reading', error: null });
    try {
      const services = (await ipcRenderer.invoke(
        'local-profile:inspect',
      )) as ImportableService[];
      this.setState({ step: 'import', services });
    } catch {
      this.setState({ step: 'home', error: 'read-failed' });
    }
  };

  wipeLocalData = async (): Promise<void> => {
    this.setState({ step: 'reading', error: null, confirmWipe: false });
    try {
      await ipcRenderer.invoke('local-profile:wipe');
    } catch {
      this.setState({ step: 'home', error: 'wipe-failed' });
    }
  };

  importSelection = async (
    selection: ProfileImportSelection,
  ): Promise<void> => {
    this.setState({ step: 'reading', error: null });
    try {
      await ipcRenderer.invoke('local-profile:import', selection);
    } catch {
      this.setState({ step: 'import', error: 'read-failed' });
    }
  };

  render(): ReactElement {
    const { user } = this.props.stores!;

    return (
      <ErrorBoundary>
        <UserDataPanel
          canImportFromFerdium={user.canImportFromFerdium}
          step={this.state.step}
          confirmWipe={this.state.confirmWipe}
          services={this.state.services}
          error={this.state.error}
          onStartImport={this.startImport}
          onCancelImport={() => this.setState({ step: 'home', error: null })}
          onImport={this.importSelection}
          onAskWipe={() => this.setState({ confirmWipe: true })}
          onCancelWipe={() => this.setState({ confirmWipe: false })}
          onConfirmWipe={this.wipeLocalData}
        />
      </ErrorBoundary>
    );
  }
}

export default UserDataScreen;
