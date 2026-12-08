import {
  Box,
  Chip,
  Divider,
  Link,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Paper,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { SxProps, Theme } from '@mui/material/styles';
import CloudOffIcon from '@mui/icons-material/CloudOff';
import EditCalendarIcon from '@mui/icons-material/EditCalendar';
import GitHubIcon from '@mui/icons-material/GitHub';
import PaletteIcon from '@mui/icons-material/Palette';
import VolunteerActivismIcon from '@mui/icons-material/VolunteerActivism';
import { Trans, useTranslation } from 'react-i18next';
import { useAppTheme } from '@/context/ThemeContext';
import { getAppIconPath } from '@/types/theme';

const cardSx: SxProps<Theme> = {
  p: 3,
  bgcolor: (theme) => alpha(theme.palette.background.paper, 0.8),
  backdropFilter: 'blur(4px)',
};

const About = () => {
  const { t } = useTranslation();
  const { appIcon } = useAppTheme();

  const features = [
    {
      key: 'journal',
      icon: <EditCalendarIcon color="primary" aria-hidden="true" />,
    },
    {
      key: 'prayerList',
      icon: <VolunteerActivismIcon color="primary" aria-hidden="true" />,
    },
    {
      key: 'offline',
      icon: <CloudOffIcon color="primary" aria-hidden="true" />,
    },
    {
      key: 'customization',
      icon: <PaletteIcon color="primary" aria-hidden="true" />,
    },
  ];

  return (
    <Box
      sx={{
        p: 2,
        maxWidth: 'md',
        mx: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
      }}
    >
      <Typography variant="h4" component="h1">
        {t('menu.about')}
      </Typography>

      {/* App Overview */}
      <Paper elevation={1} sx={cardSx}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            component="img"
            src={getAppIconPath(appIcon)}
            alt=""
            sx={{ width: 56, height: 56, flexShrink: 0 }}
          />
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Typography variant="h5" component="h2">
                {t('appTitle')}
              </Typography>
              <Chip
                label={t('about.version', { version: __APP_VERSION__ })}
                size="small"
                color="primary"
                variant="outlined"
              />
            </Box>
            <Typography variant="subtitle1" color="text.secondary">
              {t('about.subtitle')}
            </Typography>
          </Box>
        </Box>
        <Typography variant="body1" sx={{ mt: 2 }}>
          {t('about.description')}
        </Typography>
      </Paper>

      {/* Features */}
      <Paper elevation={1} sx={cardSx}>
        <Typography variant="h6" component="h2" gutterBottom>
          {t('about.featuresTitle')}
        </Typography>
        <List disablePadding>
          {features.map((feature) => (
            <ListItem key={feature.key} disableGutters alignItems="flex-start">
              <ListItemIcon sx={{ minWidth: 40, mt: 0.5 }}>{feature.icon}</ListItemIcon>
              <ListItemText
                primary={t(`about.features.${feature.key}.title`)}
                secondary={t(`about.features.${feature.key}.description`)}
              />
            </ListItem>
          ))}
        </List>
      </Paper>

      {/* Credits & Source */}
      <Paper elevation={1} sx={cardSx}>
        <Typography variant="h6" component="h2" gutterBottom>
          {t('about.creditsTitle')}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          <Trans
            i18nKey="about.credits.backgrounds"
            components={{
              sourceLink: (
                <Link
                  href="https://commons.wikimedia.org/wiki/File:Day_%26_Night_Mountain_Scene.svg"
                  target="_blank"
                  rel="noopener noreferrer"
                />
              ),
              authorLink: (
                <Link
                  href="https://commons.wikimedia.org/wiki/User:TJFREE"
                  target="_blank"
                  rel="noopener noreferrer"
                />
              ),
              licenseLink: (
                <Link
                  href="https://creativecommons.org/licenses/by-sa/4.0/deed.en"
                  target="_blank"
                  rel="noopener noreferrer"
                />
              ),
            }}
          />
        </Typography>

        <Divider sx={{ my: 2 }} />

        <Link
          href="https://github.com/newerik/gratia-pwa"
          target="_blank"
          rel="noopener noreferrer"
          sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}
        >
          <GitHubIcon fontSize="small" aria-hidden="true" />
          {t('about.sourceCode')}
        </Link>
      </Paper>
    </Box>
  );
};

export default About;
