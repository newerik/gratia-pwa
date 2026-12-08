import { useEffect, useState, useMemo } from 'react';
import type { ReactNode } from 'react';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';
import type { PaletteMode } from '@mui/material';
import { getAppIconKeyForColor, getAppIconPath, HEADER_COLORS } from '@/types/theme';
import { ThemeContext } from '@/context/ThemeContext';

export const AppThemeProvider = ({ children }: { children: ReactNode }) => {
  // Initialize from local storage or default
  const [mode, setMode] = useState<PaletteMode>(() => {
    const savedMode = localStorage.getItem('themeMode');
    return (savedMode as PaletteMode) || 'light';
  });

  const [headerColor, setHeaderColorState] = useState<string>(() => {
    const savedColor = localStorage.getItem('headerColor');
    return savedColor || HEADER_COLORS.Violet;
  });

  const appIcon = getAppIconKeyForColor(headerColor);

  useEffect(() => {
    const href = getAppIconPath(appIcon);
    const existingIcons = Array.from(
      document.querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="shortcut icon"]')
    );

    const primaryIcon = existingIcons[0] ?? document.createElement('link');
    primaryIcon.rel = 'icon';
    primaryIcon.type = 'image/svg+xml';
    primaryIcon.setAttribute('sizes', 'any');
    primaryIcon.href = href;

    if (!primaryIcon.parentNode) {
      document.head.appendChild(primaryIcon);
    }

    for (let i = 1; i < existingIcons.length; i += 1) {
      existingIcons[i].remove();
    }
  }, [appIcon]);

  useEffect(() => {
    let themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!themeMeta) {
      themeMeta = document.createElement('meta');
      themeMeta.name = 'theme-color';
      document.head.appendChild(themeMeta);
    }
    themeMeta.content = headerColor;

    window.GratiaAndroid?.setTheme(appIcon, headerColor, mode === 'dark');
  }, [appIcon, headerColor, mode]);

  const colorMode = useMemo(
    () => ({
      toggleColorMode: () => {
        setMode((prevMode) => {
          const newMode = prevMode === 'light' ? 'dark' : 'light';
          localStorage.setItem('themeMode', newMode);
          return newMode;
        });
      },
      setAppHeaderColor: (color: string) => {
        setHeaderColorState(color);
        localStorage.setItem('headerColor', color);
      },
      mode,
      headerColor,
      appIcon,
    }),
    [mode, headerColor, appIcon]
  );

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,
          primary: {
            main: headerColor,
          },
        },
      }),
    [mode, headerColor]
  );

  return (
    <ThemeContext.Provider value={colorMode}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeContext.Provider>
  );
};
