import { Component, type ReactElement } from 'react';
import {
  type WrappedComponentProps,
  defineMessages,
  injectIntl,
} from 'react-intl';
import type { ImportableService } from '../../../electron/profileImportTypes';
import ProfileImportForm, {
  type ProfileImportSelection,
} from '../../auth/ProfileImportForm';
import { H1 } from '../../ui/headline';

const messages = defineMessages({
  headline: {
    id: 'settings.userData.headline',
    defaultMessage: 'User data',
  },
  description: {
    id: 'settings.userData.description',
    defaultMessage:
      'Bring services across from an existing Ferdium installation on this computer. You choose which services to add, and whether logged-in browser sessions come with them.',
  },
  importButton: {
    id: 'settings.userData.importButton',
    defaultMessage: 'Choose services to import',
  },
  importUnavailable: {
    id: 'settings.userData.importUnavailable',
    defaultMessage:
      'No Ferdium profile was found. Install Ferdium or copy its data folder first.',
  },
  reading: {
    id: 'settings.userData.reading',
    defaultMessage: 'Reading the Ferdium profile...',
  },
  error: {
    id: 'settings.userData.error',
    defaultMessage: 'The Ferdium profile could not be read. Try again.',
  },
});

interface IProps extends WrappedComponentProps {
  canImportFromFerdium: boolean;
  step: 'home' | 'reading' | 'import';
  services: ImportableService[];
  error: string | null;
  onStartImport: () => void;
  onCancelImport: () => void;
  onImport: (selection: ProfileImportSelection) => void;
}

class UserDataPanel extends Component<IProps> {
  render(): ReactElement {
    const {
      canImportFromFerdium,
      step,
      services,
      error,
      onStartImport,
      onCancelImport,
      onImport,
      intl,
    } = this.props;

    return (
      <div className="settings__main">
        <div className="settings__header">
          <H1>{intl.formatMessage(messages.headline)}</H1>
        </div>
        <div className="settings__body">
          <div className="profile-import-page">
            {step === 'import' ? (
              <ProfileImportForm
                services={services}
                allowMerge
                onBack={onCancelImport}
                onSubmit={onImport}
              />
            ) : (
              <>
                <p className="profile-import-page__description">
                  {intl.formatMessage(messages.description)}
                </p>
                {!canImportFromFerdium && (
                  <p className="profile-import__note">
                    {intl.formatMessage(messages.importUnavailable)}
                  </p>
                )}
                {error && (
                  <p className="profile-import__error">
                    {intl.formatMessage(messages.error)}
                  </p>
                )}
                {step === 'reading' ? (
                  <p>{intl.formatMessage(messages.reading)}</p>
                ) : (
                  <button
                    type="button"
                    className="button"
                    disabled={!canImportFromFerdium}
                    onClick={onStartImport}
                  >
                    {intl.formatMessage(messages.importButton)}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default injectIntl(UserDataPanel);
