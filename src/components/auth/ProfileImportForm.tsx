import { type ReactElement, useState } from 'react';
import {
  type WrappedComponentProps,
  defineMessages,
  injectIntl,
} from 'react-intl';
import type { ImportableService } from '../../electron/profileImportTypes';

const messages = defineMessages({
  intro: {
    id: 'localProfile.import.intro',
    defaultMessage:
      'Choose which services to bring over from the Ferdium profile on this computer.',
  },
  empty: {
    id: 'localProfile.import.empty',
    defaultMessage: 'This Ferdium profile has no services to import.',
  },
  selectAll: {
    id: 'localProfile.import.selectAll',
    defaultMessage: 'Select all',
  },
  selectNone: {
    id: 'localProfile.import.selectNone',
    defaultMessage: 'Select none',
  },
  sessionSaved: {
    id: 'localProfile.import.sessionSaved',
    defaultMessage: 'Session saved',
  },
  noSession: {
    id: 'localProfile.import.noSession',
    defaultMessage: 'No session',
  },
  copyLegend: {
    id: 'localProfile.import.copyLegend',
    defaultMessage: 'What to copy',
  },
  settingsOnly: {
    id: 'localProfile.import.settingsOnly',
    defaultMessage: 'Services and user settings',
  },
  settingsAndSessions: {
    id: 'localProfile.import.settingsAndSessions',
    defaultMessage: 'Services, user settings, and browser sessions',
  },
  mergeLegend: {
    id: 'localProfile.import.mergeLegend',
    defaultMessage: 'Services already in FerdiumECA',
  },
  merge: {
    id: 'localProfile.import.merge',
    defaultMessage: 'Keep them and add the selected services',
  },
  replace: {
    id: 'localProfile.import.replace',
    defaultMessage: 'Replace them with the selected services',
  },
  importButton: {
    id: 'localProfile.import.confirm',
    defaultMessage: 'Import selected services',
  },
  back: {
    id: 'localProfile.import.back',
    defaultMessage: 'Back',
  },
});

export interface ProfileImportSelection {
  serviceIds: string[];
  includeSessions: boolean;
  merge: boolean;
}

interface IProps extends WrappedComponentProps {
  services: ImportableService[];
  allowMerge: boolean;
  onBack: () => void;
  onSubmit: (selection: ProfileImportSelection) => void;
}

const ProfileImportForm = ({
  services,
  allowMerge,
  onBack,
  onSubmit,
  intl,
}: IProps): ReactElement => {
  const [selectedIds, setSelectedIds] = useState<string[]>(
    services.map(service => service.serviceId),
  );
  const [includeSessions, setIncludeSessions] = useState(true);
  const [merge, setMerge] = useState(allowMerge);

  const toggle = (serviceId: string): void => {
    setSelectedIds(current =>
      current.includes(serviceId)
        ? current.filter(id => id !== serviceId)
        : [...current, serviceId],
    );
  };

  return (
    <form
      className="profile-import"
      onSubmit={event => {
        event.preventDefault();
        onSubmit({
          serviceIds: selectedIds,
          includeSessions,
          merge: allowMerge && merge,
        });
      }}
    >
      <p className="profile-import__intro">
        {intl.formatMessage(messages.intro)}
      </p>
      {services.length === 0 ? (
        <p className="profile-import__note">
          {intl.formatMessage(messages.empty)}
        </p>
      ) : (
        <>
          <div className="profile-import__toolbar">
            <button
              type="button"
              className="profile-import__link"
              onClick={() =>
                setSelectedIds(services.map(service => service.serviceId))
              }
            >
              {intl.formatMessage(messages.selectAll)}
            </button>
            <button
              type="button"
              className="profile-import__link"
              onClick={() => setSelectedIds([])}
            >
              {intl.formatMessage(messages.selectNone)}
            </button>
          </div>
          <ul className="profile-import__services">
            {services.map(service => (
              <li key={service.serviceId} className="profile-import__service">
                <label htmlFor={`import-service-${service.serviceId}`}>
                  <input
                    id={`import-service-${service.serviceId}`}
                    type="checkbox"
                    checked={selectedIds.includes(service.serviceId)}
                    onChange={() => toggle(service.serviceId)}
                  />
                  <span className="profile-import__name">{service.name}</span>
                  <span className="profile-import__recipe">
                    {service.recipeId}
                  </span>
                  <span className="profile-import__session">
                    {intl.formatMessage(
                      service.hasSession
                        ? messages.sessionSaved
                        : messages.noSession,
                    )}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <fieldset>
            <legend>{intl.formatMessage(messages.copyLegend)}</legend>
            <label
              className="profile-import__option"
              htmlFor="import-settings-only"
            >
              <input
                id="import-settings-only"
                type="radio"
                name="import-depth"
                checked={!includeSessions}
                onChange={() => setIncludeSessions(false)}
              />
              <span>{intl.formatMessage(messages.settingsOnly)}</span>
            </label>
            <label
              className="profile-import__option"
              htmlFor="import-settings-and-sessions"
            >
              <input
                id="import-settings-and-sessions"
                type="radio"
                name="import-depth"
                checked={includeSessions}
                onChange={() => setIncludeSessions(true)}
              />
              <span>{intl.formatMessage(messages.settingsAndSessions)}</span>
            </label>
          </fieldset>
          {allowMerge && (
            <fieldset>
              <legend>{intl.formatMessage(messages.mergeLegend)}</legend>
              <label className="profile-import__option" htmlFor="import-merge">
                <input
                  id="import-merge"
                  type="radio"
                  name="import-merge"
                  checked={merge}
                  onChange={() => setMerge(true)}
                />
                <span>{intl.formatMessage(messages.merge)}</span>
              </label>
              <label
                className="profile-import__option"
                htmlFor="import-replace"
              >
                <input
                  id="import-replace"
                  type="radio"
                  name="import-merge"
                  checked={!merge}
                  onChange={() => setMerge(false)}
                />
                <span>{intl.formatMessage(messages.replace)}</span>
              </label>
            </fieldset>
          )}
        </>
      )}
      <div className="profile-import__actions">
        {services.length > 0 && (
          <button
            type="submit"
            className="button"
            disabled={selectedIds.length === 0}
          >
            {intl.formatMessage(messages.importButton)}
          </button>
        )}
        <button type="button" className="button button--ghost" onClick={onBack}>
          {intl.formatMessage(messages.back)}
        </button>
      </div>
    </form>
  );
};

export default injectIntl(ProfileImportForm);
