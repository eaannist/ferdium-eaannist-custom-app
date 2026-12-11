import { Component, type ReactElement } from 'react';
import {
  type WrappedComponentProps,
  defineMessages,
  injectIntl,
} from 'react-intl';
import Button from '../../ui/button';
import { H1 } from '../../ui/headline';

const messages = defineMessages({
  headline: {
    id: 'settings.userData.headline',
    defaultMessage: 'User data',
  },
  description: {
    id: 'settings.userData.description',
    defaultMessage:
      'Import browser sessions from an existing Ferdium installation on this computer. Service settings in FerdiumECA are not replaced.',
  },
  importButton: {
    id: 'settings.userData.importButton',
    defaultMessage: 'Import sessions from Ferdium',
  },
  importUnavailable: {
    id: 'settings.userData.importUnavailable',
    defaultMessage:
      'No Ferdium profile was found. Install Ferdium or copy its data folder first.',
  },
  working: {
    id: 'settings.userData.working',
    defaultMessage: 'Copying sessions…',
  },
});

interface IProps extends WrappedComponentProps {
  canImportFromFerdium: boolean;
  isWorking: boolean;
  onImportSessions: () => void;
}

class UserDataPanel extends Component<IProps> {
  render(): ReactElement {
    const { canImportFromFerdium, isWorking, onImportSessions, intl } =
      this.props;

    return (
      <div className="settings__main">
        <H1>{intl.formatMessage(messages.headline)}</H1>
        <p>{intl.formatMessage(messages.description)}</p>
        {!canImportFromFerdium && (
          <p>{intl.formatMessage(messages.importUnavailable)}</p>
        )}
        <Button
          buttonType="secondary"
          disabled={!canImportFromFerdium || isWorking}
          onClick={onImportSessions}
          label={
            isWorking
              ? intl.formatMessage(messages.working)
              : intl.formatMessage(messages.importButton)
          }
        />
      </div>
    );
  }
}

export default injectIntl(UserDataPanel);
