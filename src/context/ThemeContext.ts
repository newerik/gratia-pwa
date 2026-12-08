import { createContext, useContext } from 'react';
import type { PaletteMode } from '@mui/material';
import { DEFAULT_APP_ICON, HEADER_COLORS } from '@/types/theme';
import type { AppIconKey } from '@/types/theme';

interface ThemeContextType {
  mode: PaletteMode;
  headerColor: string;
  appIcon: AppIconKey;
  toggleColorMode: () => void;
  setAppHeaderColor: (color: string) => void;
  setAppIcon: (icon: AppIconKey) => void;
}

export const ThemeContext = createContext<ThemeContextType>({
  mode: 'light',
  headerColor: HEADER_COLORS.Violet,
  appIcon: DEFAULT_APP_ICON,
  toggleColorMode: () => {},
  setAppHeaderColor: () => {},
  setAppIcon: () => {},
});

export const useAppTheme = () => useContext(ThemeContext);
