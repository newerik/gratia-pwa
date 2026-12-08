import { APP_ICONS, DEFAULT_APP_ICON, type AppIconKey } from './iconPalettes';

export { APP_ICONS, DEFAULT_APP_ICON, type AppIconKey };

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

export function getAppIconKeyForColor(color: string): AppIconKey {
  const entry = Object.entries(HEADER_COLORS).find(([, hex]) => hex === color);
  return entry ? (entry[0].toLowerCase() as AppIconKey) : DEFAULT_APP_ICON;
}

export function getAppIconPath(icon: AppIconKey): string {
  return `${import.meta.env.BASE_URL}icons/icon-${icon}.svg`;
}
