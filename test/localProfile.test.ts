import { LOCAL_SERVER } from '../src/config';

jest.mock('fs-extra', () => ({
  ensureDir: jest.fn(),
  outputJson: jest.fn(),
  pathExists: jest.fn(),
  readJson: jest.fn(),
  copy: jest.fn(),
  remove: jest.fn(),
}));

jest.mock('../src/environment-remote', () => ({
  userDataPath: (...segments: string[]) =>
    ['C:', 'profile', ...segments].join('/'),
}));

jest.mock('electron', () => ({
  __esModule: true,
  app: {
    getPath: () => 'C:/Users/me/AppData/Roaming',
  },
}));

const fs = jest.requireMock('fs-extra');

const { getLocalProfileState } = jest.requireActual<
  typeof import('../src/electron/localProfile')
>('../src/electron/localProfile');

describe('local profile migration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    fs.outputJson.mockImplementation(async () => {});
  });

  it('marks an existing local-server profile without showing first-run UI', async () => {
    let profileFlagWritten = false;
    fs.outputJson.mockImplementation(async (path: string) => {
      if (String(path).endsWith('local-profile.json')) {
        profileFlagWritten = true;
      }
    });
    fs.pathExists.mockImplementation(async (path: string) => {
      if (path.endsWith('local-profile.json')) {
        return profileFlagWritten;
      }
      if (path.endsWith('settings.json') || path.endsWith('server.sqlite')) {
        return true;
      }
      return false;
    });
    fs.readJson.mockResolvedValue({ server: LOCAL_SERVER });

    const state = await getLocalProfileState();

    expect(state.hasProfile).toBe(true);
    expect(fs.outputJson).toHaveBeenCalled();
  });

  it('requires first-run setup when no profile flag and no local server settings', async () => {
    fs.pathExists.mockImplementation(async (path: string) => {
      if (path.endsWith('local-profile.json')) {
        return false;
      }
      if (path.endsWith('settings.json')) {
        return true;
      }
      if (path.endsWith('Ferdium')) {
        return true;
      }
      return false;
    });
    fs.readJson.mockResolvedValue({ server: 'https://api.ferdium.org' });

    const state = await getLocalProfileState();

    expect(state.hasProfile).toBe(false);
    expect(state.canImportFromFerdium).toBe(true);
    expect(fs.outputJson).not.toHaveBeenCalled();
  });

  it('keeps the first-run screen when settings exist but the database does not', async () => {
    fs.pathExists.mockImplementation(async (path: string) => {
      if (
        path.endsWith('local-profile.json') ||
        path.endsWith('server.sqlite')
      ) {
        return false;
      }
      if (path.endsWith('settings.json')) {
        return true;
      }
      return false;
    });

    const state = await getLocalProfileState();

    expect(state.hasProfile).toBe(false);
    expect(fs.outputJson).not.toHaveBeenCalled();
  });
});
