export const APP_ICONS = ['red', 'orange', 'yellow', 'green', 'blue', 'indigo', 'violet'] as const;

export type AppIconKey = (typeof APP_ICONS)[number];

export const DEFAULT_APP_ICON: AppIconKey = 'violet';

export interface IconPalette {
  bg: readonly [string, string];
  glow: { color: string; opacity: number };
  mark: readonly [string, string, string];
  markVariant: 'light' | 'dark';
}

export const ICON_PALETTES: Record<AppIconKey, IconPalette> = {
  red: {
    bg: ['#f44336', '#b71c1c'],
    glow: { color: '#fff3d6', opacity: 0.26 },
    mark: ['#ffffff', '#fff6de', '#f5dfa8'],
    markVariant: 'light',
  },
  orange: {
    bg: ['#ffa726', '#d84315'],
    glow: { color: '#fff7d6', opacity: 0.3 },
    mark: ['#ffffff', '#fff9e8', '#fce7b8'],
    markVariant: 'light',
  },
  yellow: {
    bg: ['#fff159', '#f5a600'],
    glow: { color: '#ffffff', opacity: 0.42 },
    mark: ['#6b3b06', '#4d2703', '#381b01'],
    markVariant: 'dark',
  },
  green: {
    bg: ['#56c25b', '#1b7a38'],
    glow: { color: '#f6ffd9', opacity: 0.26 },
    mark: ['#ffffff', '#fff8e3', '#f5e2ae'],
    markVariant: 'light',
  },
  blue: {
    bg: ['#38a6ff', '#0d5bbd'],
    glow: { color: '#e6f7ff', opacity: 0.28 },
    mark: ['#ffffff', '#fff8e6', '#f5e2b0'],
    markVariant: 'light',
  },
  indigo: {
    bg: ['#5c6bc0', '#232d7a'],
    glow: { color: '#ebe8ff', opacity: 0.26 },
    mark: ['#ffffff', '#fff7e2', '#f5dfa8'],
    markVariant: 'light',
  },
  violet: {
    bg: ['#b03bc4', '#63147a'],
    glow: { color: '#ffebfa', opacity: 0.26 },
    mark: ['#ffffff', '#fff6de', '#f5dfa8'],
    markVariant: 'light',
  },
};

function replaceGradientBlock(
  svg: string,
  pattern: RegExp,
  replacement: string,
  label: string
): string {
  if (!pattern.test(svg)) {
    throw new Error(`Missing ${label} gradient in base favicon SVG`);
  }
  return svg.replace(pattern, replacement);
}

export function renderThemedIconSvg(baseFaviconSvg: string, icon: AppIconKey): string {
  const palette = ICON_PALETTES[icon];

  let result = replaceGradientBlock(
    baseFaviconSvg,
    /<linearGradient\s+id="bg"[^>]*>[\s\S]*?<\/linearGradient>/,
    `<linearGradient id="bg" x1="15%" y1="10%" x2="85%" y2="95%">
      <stop offset="0%" stop-color="${palette.bg[0]}" />
      <stop offset="100%" stop-color="${palette.bg[1]}" />
    </linearGradient>`,
    'bg'
  );

  result = replaceGradientBlock(
    result,
    /<radialGradient\s+id="glow"[^>]*>[\s\S]*?<\/radialGradient>/,
    `<radialGradient id="glow" cx="72%" cy="24%" r="52%">
      <stop offset="0%" stop-color="${palette.glow.color}" stop-opacity="${palette.glow.opacity.toFixed(2)}" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />
    </radialGradient>`,
    'glow'
  );

  result = replaceGradientBlock(
    result,
    /<linearGradient\s+id="mark"[^>]*>[\s\S]*?<\/linearGradient>/,
    `<linearGradient id="mark" x1="15%" y1="10%" x2="85%" y2="90%">
      <stop offset="0%" stop-color="${palette.mark[0]}" />
      <stop offset="55%" stop-color="${palette.mark[1]}" />
      <stop offset="100%" stop-color="${palette.mark[2]}" />
    </linearGradient>`,
    'mark'
  );

  return result;
}
