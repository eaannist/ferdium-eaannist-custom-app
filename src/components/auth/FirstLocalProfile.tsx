import { Component, type ReactElement } from 'react';
import {
  type WrappedComponentProps,
  defineMessages,
  injectIntl,
} from 'react-intl';

const messages = defineMessages({
  title: {
    id: 'localProfile.title',
    defaultMessage: 'Set up your local profile',
  },
  description: {
    id: 'localProfile.description',
    defaultMessage:
      'FerdiumECA keeps all data on this computer. Import an existing Ferdium profile or start with an empty profile.',
  },
  importButton: {
    id: 'localProfile.importButton',
    defaultMessage: 'Import from Ferdium',
  },
  freshButton: {
    id: 'localProfile.freshButton',
    defaultMessage: 'Start from scratch',
  },
  importUnavailable: {
    id: 'localProfile.importUnavailable',
    defaultMessage:
      'No Ferdium profile was found on this computer. Install Ferdium first or start from scratch.',
  },
});

interface IProps extends WrappedComponentProps {
  canImportFromFerdium: boolean;
  onImport: () => void;
  onStartFresh: () => void;
}

class FirstLocalProfile extends Component<IProps> {
  render(): ReactElement {
    const { canImportFromFerdium, onImport, onStartFresh, intl } = this.props;

    return (
      <div className="local-profile">
        <img
          src="./assets/images/logo.svg"
          className="local-profile__logo"
          alt=""
        />
        <h1>{intl.formatMessage(messages.title)}</h1>
        <p>{intl.formatMessage(messages.description)}</p>
        {!canImportFromFerdium && (
          <p className="local-profile__note">
            {intl.formatMessage(messages.importUnavailable)}
          </p>
        )}
        <div className="local-profile__actions">
          {canImportFromFerdium && (
            <button type="button" className="button" onClick={onImport}>
              {intl.formatMessage(messages.importButton)}
            </button>
          )}
          <button
            type="button"
            className="button button--ghost"
            onClick={onStartFresh}
          >
            {intl.formatMessage(messages.freshButton)}
          </button>
        </div>
      </div>
    );
  }
}

export default injectIntl(FirstLocalProfile);
