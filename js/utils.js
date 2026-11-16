export const COLOR_PRESETS = {
  ocean:  { boid: '#3fb8ff', bg: '#0b1020', tree: '#5ec8ff' },
  sunset: { boid: '#ff7a45', bg: '#1a0f1f', tree: '#ffb36b' },
  neon:   { boid: '#39ff88', bg: '#05050a', tree: '#ff3df2' },
  mono:   { boid: '#cfd8ff', bg: '#000000', tree: '#666666' },
};

/**
 * Converts a 6-digit hex color string into [hue (0-360), saturation (0-100), lightness (0-100)].
 */
export function hexToHSL(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const delta = max - min;

  let hue = 0;
  let saturation = 0;

  if (delta !== 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1));

    if (max === r) {
      hue = ((g - b) / delta) % 6;
    } else if (max === g) {
      hue = (b - r) / delta + 2;
    } else {
      hue = (r - g) / delta + 4;
    }
  }

  return [
    (hue * 60 + 360) % 360,
    saturation * 100,
    lightness * 100,
  ];
}

/**
 * Converts a 6-digit hex color string into an `rgba()` CSS string.
 */
export function hexToRGBA(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
