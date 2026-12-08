import { useState } from 'react';
import { Box, ButtonBase, Collapse, IconButton, Paper, Tooltip, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';
import { addDays, format, isSameDay, isToday, startOfWeek } from 'date-fns';
import type { Locale } from 'date-fns';
import { useTranslation } from 'react-i18next';
import DayWithDot from '@/components/DayWithDot';
import type { DayWithDotProps } from '@/components/DayWithDot';

interface MobileWeekStripProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  highlightedDays: Set<string>;
  dateLocale: Locale;
}

const MobileWeekStrip = ({
  selectedDate,
  onSelectDate,
  highlightedDays,
  dateLocale,
}: MobileWeekStripProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const [isExpanded, setIsExpanded] = useState(false);

  const selectedKey = format(selectedDate, 'yyyy-MM-dd');
  const [weekAnchor, setWeekAnchor] = useState<{ baseKey: string; date: Date }>({
    baseKey: selectedKey,
    date: selectedDate,
  });

  const effectiveAnchor = weekAnchor.baseKey === selectedKey ? weekAnchor.date : selectedDate;
  const weekStart = startOfWeek(effectiveAnchor, { locale: dateLocale });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const shiftWeek = (days: number) => {
    setWeekAnchor({
      baseKey: selectedKey,
      date: addDays(effectiveAnchor, days),
    });
  };

  return (
    <Paper
      elevation={1}
      sx={{
        p: 1.5,
        borderRadius: 3,
        bgcolor: alpha(theme.palette.background.paper, 0.82),
        backdropFilter: 'blur(8px)',
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 600, textTransform: 'capitalize' }}>
          {format(effectiveAnchor, 'MMMM yyyy', { locale: dateLocale })}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
          {!isExpanded && (
            <>
              <IconButton
                size="small"
                onClick={() => shiftWeek(-7)}
                aria-label={t('journal.previousDay')}
              >
                <ChevronLeftIcon fontSize="small" />
              </IconButton>
              <IconButton
                size="small"
                onClick={() => shiftWeek(7)}
                aria-label={t('journal.nextDay')}
              >
                <ChevronRightIcon fontSize="small" />
              </IconButton>
            </>
          )}
          <Tooltip title={isExpanded ? t('journal.collapseCalendar') : t('journal.expandCalendar')}>
            <IconButton
              size="small"
              onClick={() => setIsExpanded((prev) => !prev)}
              aria-label={isExpanded ? t('journal.collapseCalendar') : t('journal.expandCalendar')}
              aria-expanded={isExpanded}
            >
              {isExpanded ? (
                <ExpandLessIcon fontSize="small" />
              ) : (
                <ExpandMoreIcon fontSize="small" />
              )}
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {!isExpanded && (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.5 }}>
          {weekDays.map((day) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const selected = isSameDay(day, selectedDate);
            const today = isToday(day);
            const hasEntry = highlightedDays.has(dateStr);

            return (
              <ButtonBase
                key={dateStr}
                onClick={() => onSelectDate(day)}
                aria-pressed={selected}
                aria-label={format(day, 'PPP', { locale: dateLocale })}
                sx={{
                  py: 0.5,
                  borderRadius: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 0.375,
                }}
              >
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                  {format(day, 'EEEEE', { locale: dateLocale })}
                </Typography>
                <Box
                  sx={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.875rem',
                    fontWeight: selected || today ? 600 : 400,
                    bgcolor: selected ? 'primary.main' : 'transparent',
                    color: selected ? 'primary.contrastText' : 'text.primary',
                    border: today ? '2px solid' : 'none',
                    borderColor: selected ? 'primary.contrastText' : 'primary.main',
                  }}
                >
                  {format(day, 'd')}
                </Box>
                <Box
                  sx={{
                    width: 5,
                    height: 5,
                    borderRadius: '50%',
                    bgcolor: hasEntry ? 'primary.main' : 'transparent',
                  }}
                />
              </ButtonBase>
            );
          })}
        </Box>
      )}

      <Collapse in={isExpanded} unmountOnExit>
        <DateCalendar
          value={selectedDate}
          onChange={(val) => {
            if (val) {
              onSelectDate(val);
            }
          }}
          showDaysOutsideCurrentMonth
          fixedWeekNumber={6}
          slots={{
            day: DayWithDot,
          }}
          slotProps={{
            day: {
              highlightedDays,
            } as Partial<DayWithDotProps>,
          }}
        />
      </Collapse>
    </Paper>
  );
};

export default MobileWeekStrip;
