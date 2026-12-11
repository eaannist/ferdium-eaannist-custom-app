import { mdiClose } from '@mdi/js';
import { observer } from 'mobx-react';
import { Component, type PropsWithChildren, type ReactElement } from 'react';
import {
  type WrappedComponentProps,
  defineMessages,
  injectIntl,
} from 'react-intl';
import { isEscapeKeyPress } from '../../jsUtils';
import Icon from '../ui/icon';
import ErrorBoundary from '../util/ErrorBoundary';

const SETTINGS_PAGE_BODY_CLASS = 'settings-page-open';

const messages = defineMessages({
  closeSettings: {
    id: 'settings.app.closeSettings',
    defaultMessage: 'Close settings',
  },
});

interface IProps extends WrappedComponentProps {
  navigation: ReactElement;
  closeSettings: () => void;
}

@observer
class SettingsLayout extends Component<PropsWithChildren<IProps>> {
  constructor(props: IProps) {
    super(props);

    this.handleKeyDown = this.handleKeyDown.bind(this);
  }

  componentDidMount(): void {
    document.body.classList.add(SETTINGS_PAGE_BODY_CLASS);
    document.addEventListener('keydown', this.handleKeyDown, false);
  }

  componentWillUnmount(): void {
    document.body.classList.remove(SETTINGS_PAGE_BODY_CLASS);
    document.removeEventListener('keydown', this.handleKeyDown, false);
  }

  handleKeyDown(e: KeyboardEvent): void {
    if (isEscapeKeyPress(e.key)) {
      this.props.closeSettings();
    }
  }

  render(): ReactElement {
    const { navigation, closeSettings, children, intl } = this.props;

    return (
      <div className="settings-page">
        <ErrorBoundary>
          <div className="settings franz-form">
            {navigation}
            {children}
            <button
              type="button"
              className="settings__close"
              onClick={closeSettings}
              aria-label={intl.formatMessage(messages.closeSettings)}
            >
              <Icon icon={mdiClose} size={1.35} />
            </button>
          </div>
        </ErrorBoundary>
      </div>
    );
  }
}

export default injectIntl(SettingsLayout);
