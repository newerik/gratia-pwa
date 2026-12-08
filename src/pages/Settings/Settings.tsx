import { useState } from 'react';
import { Typography, Box, FormControl, InputLabel, Select, MenuItem, Button } from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '@/context/ThemeContext';
import { getAppIconKeyForColor, getAppIconPath, HEADER_COLORS } from '@/types/theme';

const getSelectorButtonSx = (selected: boolean) => ({
  display: 'flex',
  alignItems: 'center',
  gap: 1,
  px: 1.5,
  py: 0.75,
  textTransform: 'none',
  color: 'text.primary',
  borderWidth: 2,
  borderColor: selected ? 'text.primary' : 'transparent',
  '&:hover': {
    borderWidth: 2,
    borderColor: 'text.primary',
  },
});

const Settings = () => {
  const { t, i18n } = useTranslation();
  const { headerColor, setAppHeaderColor } = useAppTheme();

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

      {/* Theme Color */}
      <Box>
        <Typography variant="subtitle1" gutterBottom>
          {t('settings.themeColor')}
        </Typography>
        <Box
          role="group"
          aria-label={t('settings.themeColor')}
          sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}
        >
          {Object.entries(HEADER_COLORS).map(([name, color]) => {
            const selected = headerColor === color;
            const iconKey = getAppIconKeyForColor(color);
            return (
              <Button
                key={name}
                onClick={() => handleColorChange(color)}
                variant="outlined"
                aria-pressed={selected}
                sx={getSelectorButtonSx(selected)}
              >
                <Box
                  component="img"
                  src={getAppIconPath(iconKey)}
                  alt=""
                  sx={{ width: 32, height: 32, borderRadius: 1, flexShrink: 0 }}
                />
                <Typography>{t(`settings.colors.${iconKey}`)}</Typography>
              </Button>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
};

export default Settings;
