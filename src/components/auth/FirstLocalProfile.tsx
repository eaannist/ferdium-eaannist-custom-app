import { Component, type ReactElement } from 'react';
import {
  type WrappedComponentProps,
  defineMessages,
  injectIntl,
} from 'react-intl';
import { H1 } from '../ui/headline';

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
  working: {
    id: 'localProfile.working',
    defaultMessage: 'Preparing your profile…',
  },
});

interface IProps extends WrappedComponentProps {
  canImportFromFerdium: boolean;
  isWorking: boolean;
  onImport: () => void;
  onStartFresh: () => void;
}

class FirstLocalProfile extends Component<IProps> {
  render(): ReactElement {
    const { canImportFromFerdium, isWorking, onImport, onStartFresh, intl } =
      this.props;

    return (
      <div className="welcome">
        <div className="welcome__content">
          <img
            src="./assets/images/logo.svg"
            className="welcome__logo"
            alt=""
          />
        </div>
        <div className="welcome__text">
          <H1>{intl.formatMessage(messages.title)}</H1>
          <p>{intl.formatMessage(messages.description)}</p>
        </div>
        <div className="welcome__buttons">
          {canImportFromFerdium ? (
            <button
              type="button"
              className="button button__inverted"
              disabled={isWorking}
              onClick={onImport}
            >
              {intl.formatMessage(messages.importButton)}
            </button>
          ) : (
            <p className="welcome__text__change-server">
              {intl.formatMessage(messages.importUnavailable)}
            </p>
          )}
          <button
            type="button"
            className="button"
            disabled={isWorking}
            onClick={onStartFresh}
          >
            {isWorking
              ? intl.formatMessage(messages.working)
              : intl.formatMessage(messages.freshButton)}
          </button>
        </div>
      </div>
    );
  }
}

export default injectIntl(FirstLocalProfile);
