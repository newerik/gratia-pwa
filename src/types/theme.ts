export const HEADER_COLORS = {
  Red: '#f44336',
  Orange: '#ff9800',
  Yellow: '#ffeb3b',
  Green: '#4caf50',
  Blue: '#2196f3',
  Indigo: '#3f51b5',
  Violet: '#9c27b0', // Default
};

export type HeaderColorKey = keyof typeof HEADER_COLORS;

export const APP_ICONS = ['red', 'orange', 'yellow', 'green', 'blue', 'indigo', 'violet'] as const;

export type AppIconKey = (typeof APP_ICONS)[number];

export const DEFAULT_APP_ICON: AppIconKey = 'violet';

export function isAppIconKey(value: string | null): value is AppIconKey {
  return value !== null && (APP_ICONS as readonly string[]).includes(value);
}

export function getAppIconPath(icon: AppIconKey): string {
  return `${import.meta.env.BASE_URL}icons/icon-${icon}.svg`;
}
