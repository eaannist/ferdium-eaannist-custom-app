import type { CSSProperties } from 'react';

export function buildServiceIconHueSaturationFilter(
  iconHue: number,
  iconSaturation: number,
): string | undefined {
  if (iconHue === 0 && iconSaturation === 100) {
    return undefined;
  }

  return `hue-rotate(${iconHue}deg) saturate(${iconSaturation}%)`;
}

export function buildServiceIconImageFilter(
  iconHue: number,
  iconSaturation: number,
  isEnabled: boolean,
): string | undefined {
  const parts: string[] = [];
  const hueSaturation = buildServiceIconHueSaturationFilter(
    iconHue,
    iconSaturation,
  );

  if (hueSaturation) {
    parts.push(hueSaturation);
  }

  if (!isEnabled) {
    parts.push('grayscale(100%)');
  }

  if (parts.length === 0) {
    return undefined;
  }

  return parts.join(' ');
}

export function clampServiceIconTint(iconTint: number): number {
  if (!Number.isFinite(iconTint)) {
    return 0;
  }

  return Math.min(100, Math.max(0, iconTint));
}

export function buildServiceIconTintColor(
  iconHue: number,
  iconSaturation: number,
): string {
  const saturation = Math.min(100, Math.max(0, iconSaturation));

  return `hsl(${iconHue} ${saturation}% 46%)`;
}

function iconMaskUrl(iconUrl: string): string {
  return `url("${iconUrl.replaceAll('\\', '/').replaceAll('"', '\\"')}")`;
}

export function buildServiceIconTintOverlayStyle(
  iconUrl: string,
  iconHue: number,
  iconSaturation: number,
  iconTint: number,
): CSSProperties | undefined {
  const tint = clampServiceIconTint(iconTint);

  if (tint <= 0 || !iconUrl) {
    return undefined;
  }

  const mask = iconMaskUrl(iconUrl);

  // The overlay shares the image grid cell and is stretched to that box.
  // `contain` centers the SVG in any extra space (the global `div { height: 100% }`
  // rule makes the preview wrapper taller than the bitmap) and Chromium's
  // intrinsic size for an SVG mask does not match `<img>`, so the tint shifts.
  return {
    alignSelf: 'stretch',
    backgroundColor: buildServiceIconTintColor(iconHue, iconSaturation),
    display: 'block',
    gridArea: '1 / 1',
    height: '100%',
    justifySelf: 'stretch',
    maskImage: mask,
    maskMode: 'alpha',
    maskPosition: '0 0',
    maskRepeat: 'no-repeat',
    maskSize: '100% 100%',
    opacity: tint / 100,
    pointerEvents: 'none',
    width: '100%',
    WebkitMaskImage: mask,
    WebkitMaskPosition: '0 0',
    WebkitMaskRepeat: 'no-repeat',
    WebkitMaskSize: '100% 100%',
  };
}
