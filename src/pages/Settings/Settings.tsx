import { useState } from 'react';
import { Typography, Box, FormControl, InputLabel, Select, MenuItem, Button } from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '@/context/ThemeContext';
import { APP_ICONS, getAppIconPath, HEADER_COLORS } from '@/types/theme';

const Settings = () => {
  const { t, i18n } = useTranslation();
  const { headerColor, setAppHeaderColor, appIcon, setAppIcon } = useAppTheme();

  // Determine current selection: if localStorage has a value, use it; otherwise 'system'
  const [currentSelection, setCurrentSelection] = useState(
    () => localStorage.getItem('i18nextLng') || 'system'
  );

  const handleLanguageChange = (event: SelectChangeEvent) => {
    const value = event.target.value;
    setCurrentSelection(value);
    if (value === 'system') {
      localStorage.removeItem('i18nextLng');
      i18n.changeLanguage();
    } else {
      localStorage.setItem('i18nextLng', value);
      i18n.changeLanguage(value);
    }
  };

  const handleColorChange = (color: string) => {
    setAppHeaderColor(color);
  };

  return (
    <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Typography variant="h4">{t('menu.settings')}</Typography>

      {/* Language */}
      <FormControl fullWidth>
        <InputLabel id="language-select-label">{t('settings.language')}</InputLabel>
        <Select
          labelId="language-select-label"
          value={currentSelection}
          label={t('settings.language')}
          onChange={handleLanguageChange}
        >
          <MenuItem value="system">{t('settings.deviceDefault')}</MenuItem>
          <MenuItem value="en">English</MenuItem>
          <MenuItem value="hu">Magyar</MenuItem>
          <MenuItem value="de">Deutsch</MenuItem>
          <MenuItem value="fr">Français</MenuItem>
        </Select>
      </FormControl>

      {/* Header Color */}
      <Box>
        <Typography variant="subtitle1" gutterBottom>
          {t('settings.headerColor')}
        </Typography>
        <Box
          role="group"
          aria-label={t('settings.headerColor')}
          sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}
        >
          {Object.entries(HEADER_COLORS).map(([name, color]) => (
            <Button
              key={name}
              onClick={() => handleColorChange(color)}
              variant={headerColor === color ? 'outlined' : 'text'}
              aria-pressed={headerColor === color}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                textTransform: 'none',
                color: 'text.primary',
                borderColor: 'text.primary',
                borderWidth: headerColor === color ? 2 : 0,
                '&:hover': {
                  borderWidth: headerColor === color ? 2 : 1,
                  borderColor: 'text.primary',
                },
              }}
            >
              <Box
                sx={{
                  width: 24,
                  height: 24,
                  bgcolor: color,
                  borderRadius: 1,
                  border: '1px solid rgba(0,0,0,0.1)',
                }}
              />
              <Typography>{t(`settings.colors.${name.toLowerCase()}`)}</Typography>
            </Button>
          ))}
        </Box>
      </Box>

      {/* App Icon */}
      <Box>
        <Typography variant="subtitle1" gutterBottom>
          {t('settings.appIcon')}
        </Typography>
        <Box
          role="group"
          aria-label={t('settings.appIcon')}
          sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}
        >
          {APP_ICONS.map((iconKey) => (
            <Button
              key={iconKey}
              onClick={() => setAppIcon(iconKey)}
              variant={appIcon === iconKey ? 'outlined' : 'text'}
              aria-pressed={appIcon === iconKey}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                textTransform: 'none',
                color: 'text.primary',
                borderColor: 'text.primary',
                borderWidth: appIcon === iconKey ? 2 : 0,
                '&:hover': {
                  borderWidth: appIcon === iconKey ? 2 : 1,
                  borderColor: 'text.primary',
                },
              }}
            >
              <Box
                component="img"
                src={getAppIconPath(iconKey)}
                alt=""
                sx={{ width: 32, height: 32, borderRadius: 1 }}
              />
              <Typography>{t(`settings.colors.${iconKey}`)}</Typography>
            </Button>
          ))}
        </Box>
      </Box>
    </Box>
  );
};

export default Settings;
