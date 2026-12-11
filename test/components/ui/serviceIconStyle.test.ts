import {
  buildServiceIconHueSaturationFilter,
  buildServiceIconImageFilter,
  getServiceIconLettersOverlay,
} from '../../../src/helpers/serviceIconStyle';

describe('serviceIconStyle', () => {
  describe('buildServiceIconHueSaturationFilter', () => {
    it('returns undefined for default hue and saturation', () => {
      expect(buildServiceIconHueSaturationFilter(0, 100)).toBeUndefined();
    });

    it('includes hue-rotate and saturate for non-default values', () => {
      const filter = buildServiceIconHueSaturationFilter(120, 150);

      expect(filter).toContain('hue-rotate(120deg)');
      expect(filter).toContain('saturate(150%)');
    });
  });

  describe('buildServiceIconImageFilter', () => {
    it('adds grayscale when the service is disabled', () => {
      expect(buildServiceIconImageFilter(0, 100, false)).toBe(
        'grayscale(100%)',
      );
    });

    it('combines tint and grayscale when both apply', () => {
      const filter = buildServiceIconImageFilter(90, 80, false);

      expect(filter).toContain('hue-rotate(90deg)');
      expect(filter).toContain('saturate(80%)');
      expect(filter).toContain('grayscale(100%)');
    });
  });

  describe('getServiceIconLettersOverlay', () => {
    it('returns null for empty letters', () => {
      expect(getServiceIconLettersOverlay('')).toBeNull();
      expect(getServiceIconLettersOverlay('   ')).toBeNull();
    });

    it('returns one letter unchanged', () => {
      expect(getServiceIconLettersOverlay('A')).toBe('A');
    });

    it('returns at most two letters', () => {
      expect(getServiceIconLettersOverlay('AB')).toBe('AB');
      expect(getServiceIconLettersOverlay('ABC')).toBe('AB');
    });
  });
});
