export function parseHex(s) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(s).trim());
  if (!m) throw new Error('not a hex colour');
  let h = m[1]; if (h.length === 3) h = [...h].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
export const toHex = ([r, g, b]) => '#' + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');

export function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  let h = 0, s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return [h, s * 100, l * 100];
}
export function hslToRgb([h, s, l]) {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [r + m, g + m, b + m].map((v) => Math.round(v * 255));
}

const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const gam = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

export function luminance(rgb) { const [r, g, b] = rgb.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
export function contrast(a, b) { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }
export const grade = (ratio) => (ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA large' : 'Fail');

// OKLab / OKLCH (Bjorn Ottosson), which spaces lightness more evenly than HSL.
export function rgbToOklch(rgb) {
  const [r, g, b] = rgb.map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}
export function oklchToRgb([L, C, h]) {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) => Math.round(Math.min(255, Math.max(0, gam(Math.min(1, Math.max(0, v)))))));
}

export function harmony(hex, kind) {
  const [h, s, l] = rgbToHsl(parseHex(hex));
  const offsets = { complement: [0, 180], triad: [0, 120, 240], analogous: [-30, 0, 30], split: [0, 150, 210], tetrad: [0, 90, 180, 270] }[kind];
  if (!offsets) throw new Error('unknown harmony');
  return offsets.map((o) => toHex(hslToRgb([h + o, s, l])));
}

// Ten step ramp from light to dark at the same hue, stepping evenly in OKLCH lightness.
export function ramp(hex, steps = 10) {
  const [, C, h] = rgbToOklch(parseHex(hex));
  return Array.from({ length: steps }, (_, i) => { const L = 0.97 - (0.82 * i) / (steps - 1); return toHex(oklchToRgb([L, Math.min(C, 0.2) * Math.max(0.12, 1 - Math.abs(L - 0.62) * 2.2), h])); });
}

// Pick whichever of black or white text reads better on the background.
export function textOn(hex) { const bg = parseHex(hex); return contrast(bg, [255, 255, 255]) >= contrast(bg, [20, 20, 20]) ? '#ffffff' : '#141414'; }

// Move the lightness of a colour until it reaches a target contrast against a background.
export function fixContrast(fg, bg, target = 4.5) {
  const b = parseHex(bg); let [h, s, l] = rgbToHsl(parseHex(fg));
  const dir = luminance(b) > 0.5 ? -1 : 1;
  for (let i = 0; i < 100 && contrast(hslToRgb([h, s, l]), b) < target; i++) l = Math.min(100, Math.max(0, l + dir));
  return toHex(hslToRgb([h, s, l]));
}
