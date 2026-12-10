import { useState } from 'react';
import { Box, CardActionArea, IconButton, Paper, TextField, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import ClearIcon from '@mui/icons-material/Clear';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import SearchIcon from '@mui/icons-material/Search';
import { format } from 'date-fns';
import type { Locale } from 'date-fns';
import { useTranslation } from 'react-i18next';
import type { JournalEntrySummary } from './journalUtils';

interface JournalTimelineProps {
  entries: JournalEntrySummary[];
  onSelectEntry: (date: Date) => void;
  dateLocale: Locale;
}

const JournalTimeline = ({ entries, onSelectEntry, dateLocale }: JournalTimelineProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const [query, setQuery] = useState('');

  const trimmedQuery = query.trim().toLowerCase();
  const filteredEntries = trimmedQuery
    ? entries.filter((entry) => {
        const formattedDate = format(entry.date, 'PPP', { locale: dateLocale }).toLowerCase();
        return (
          entry.plainText.replace(/\s+/g, ' ').toLowerCase().includes(trimmedQuery) ||
          formattedDate.includes(trimmedQuery)
        );
      })
    : entries;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, minHeight: 0, flexGrow: 1 }}>
      {/* Search Bar */}
      <Paper
        elevation={1}
        sx={{
          px: 1.5,
          py: 0.75,
          borderRadius: 3,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          bgcolor: alpha(theme.palette.background.paper, 0.9),
          backdropFilter: 'blur(8px)',
          border: '1px solid',
          borderColor: 'divider',
          flexShrink: 0,
        }}
      >
        <SearchIcon fontSize="small" color="action" aria-hidden="true" />
        <TextField
          fullWidth
          variant="standard"
          placeholder={t('journal.searchPlaceholder')}
          slotProps={{ input: { disableUnderline: true } }}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <IconButton size="small" onClick={() => setQuery('')} aria-label={t('common.dismiss')}>
            <ClearIcon fontSize="small" />
          </IconButton>
        )}
      </Paper>

      {/* Entries List */}
      <Box sx={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 1.5, pb: 2 }}>
        {filteredEntries.length === 0 ? (
          <Paper
            elevation={0}
            sx={{
              p: 4,
              borderRadius: 3,
              textAlign: 'center',
              bgcolor: alpha(theme.palette.background.paper, 0.76),
              backdropFilter: 'blur(6px)',
              border: '1px solid',
              borderColor: 'divider',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 1.5,
            }}
          >
            <MenuBookOutlinedIcon
              sx={{ fontSize: 40, color: 'text.disabled' }}
              aria-hidden="true"
            />
            <Typography color="text.secondary">
              {trimmedQuery ? t('journal.noSearchResults') : t('journal.noTimelineEntries')}
            </Typography>
          </Paper>
        ) : (
          filteredEntries.map((entry) => (
            <Paper
              key={entry.dateStr}
              elevation={0}
              sx={{
                borderRadius: 3,
                overflow: 'hidden',
                bgcolor: alpha(theme.palette.background.paper, 0.84),
                backdropFilter: 'blur(8px)',
                border: '1px solid',
                borderColor: 'divider',
              }}
            >
              <CardActionArea onClick={() => onSelectEntry(entry.date)} sx={{ p: 2 }}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1,
                    mb: 0.75,
                  }}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {format(entry.date, 'PPP', { locale: dateLocale })}
                  </Typography>
                </Box>
                <Box
                  dangerouslySetInnerHTML={{ __html: entry.html }}
                  sx={{
                    typography: 'body2',
                    color: 'text.secondary',
                    textAlign: 'left',
                    lineHeight: 1.5,
                    maxHeight: '9em',
                    overflow: 'hidden',
                    wordBreak: 'break-word',
                    '& p, & div': { m: 0 },
                    '& p + p': { mt: 0.5 },
                    '& ul, & ol': { m: 0, pl: 2.5 },
                    '& li': { my: 0.125 },
                    '& a': { pointerEvents: 'none' },
                  }}
                />
              </CardActionArea>
            </Paper>
          ))
        )}
      </Box>
    </Box>
  );
};

export default JournalTimeline;
