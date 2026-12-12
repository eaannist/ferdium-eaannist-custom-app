import {
  LIVE_API_FERDIUM_WEBSITE,
  LOCAL_HOSTNAME,
  SERVER_NOT_LOADED,
} from '../config';
/**
 * Get API base URL from store
 */
import { API_VERSION } from '../environment-remote';
import { fixUrl } from '../helpers/url-helpers';

// Note: This cannot be used from the internal-server since we are not running within the context of a browser window
export default function apiBase(withVersion = true) {
  const stores = (window as any).ferdium?.stores;
  if (!stores?.settings?.loaded) {
    return SERVER_NOT_LOADED;
  }

  const url = `http://${LOCAL_HOSTNAME}:${stores.requests.localServerPort}`;
  return fixUrl(withVersion ? `${url}/${API_VERSION}` : url);
}

export const needsToken = (): boolean => true;

export const localServerToken = (): string | undefined =>
  (window as any).ferdium?.stores?.requests?.localServerToken;

export const importExportURL = () => {
  const base = apiBase(false);
  return needsToken() ? `${base}/token/${localServerToken()}` : base;
};

export const serverBase = (): string => fixUrl(LIVE_API_FERDIUM_WEBSITE);

export const serverName = (): string => 'Local';
