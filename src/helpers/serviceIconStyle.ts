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
