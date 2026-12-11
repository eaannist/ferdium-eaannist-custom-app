import { centeredWindowPosition } from '../../src/electron/windowUtils';

jest.mock('electron', () => ({
  screen: {
    getAllDisplays: () => [],
  },
}));

describe('centeredWindowPosition', () => {
  it('places the window in the middle of the work area', () => {
    expect(
      centeredWindowPosition(
        { x: 0, y: 0, width: 1920, height: 1080 },
        { width: 800, height: 600 },
      ),
    ).toEqual({ x: 560, y: 240 });
  });

  it('keeps a left-hand display offset', () => {
    expect(
      centeredWindowPosition(
        { x: -1920, y: 40, width: 1920, height: 1040 },
        { width: 800, height: 600 },
      ),
    ).toEqual({ x: -1360, y: 260 });
  });
});
