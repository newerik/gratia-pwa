import { useEffect, useRef, useState } from 'react';
import { Box, Button, IconButton, Paper, Typography, useMediaQuery, useTheme } from '@mui/material';
import { alpha } from '@mui/material/styles';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CloseIcon from '@mui/icons-material/Close';
import ViewAgendaOutlinedIcon from '@mui/icons-material/ViewAgendaOutlined';
import VolunteerActivismOutlinedIcon from '@mui/icons-material/VolunteerActivismOutlined';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';
import { addDays, format, isToday, subDays } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { ContentEditableEvent } from 'react-simple-wysiwyg';
import DayWithDot from '@/components/DayWithDot';
import type { DayWithDotProps } from '@/components/DayWithDot';
import JournalView from '@/components/JournalView';
import TextEditor from '@/components/TextEditor';
import { useDateLocale } from '@/hooks';
import { isContentEmpty } from '@/utils/textUtils';
import JournalTimeline from './JournalTimeline';
import MobileWeekStrip from './MobileWeekStrip';
import {
  escapeHtml,
  getArchivedPrayersForDate,
  getInitialHighlightedDays,
  getStorageKey,
  loadAllJournalEntries,
} from './journalUtils';
import type { JournalEntrySummary } from './journalUtils';

type JournalViewMode = 'calendar' | 'timeline';

const GratitudeJournal = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const dateLocale = useDateLocale();

  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState<JournalViewMode>('calendar');
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [content, setContent] = useState<string>(
    () => localStorage.getItem(getStorageKey(selectedDate)) || ''
  );
  const [highlightedDays, setHighlightedDays] = useState<Set<string>>(getInitialHighlightedDays);
  const [allEntries, setAllEntries] = useState<JournalEntrySummary[]>(loadAllJournalEntries);
  const isEditing = searchParams.get('edit') === '1';
  const [justSaved, setJustSaved] = useState(false);
  const [dismissedPrayerDates, setDismissedPrayerDates] = useState<Set<string>>(() => new Set());
  const savedTimerRef = useRef<number | null>(null);
  const hasPushedEditorHistoryRef = useRef(false);

  const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');
  const selectedDateStrRef = useRef(selectedDateStr);

  useEffect(() => {
    selectedDateStrRef.current = selectedDateStr;
  }, [selectedDateStr]);

  useEffect(() => {
    if (!isEditing) {
      hasPushedEditorHistoryRef.current = false;
    }
  }, [isEditing]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  const markSaved = () => {
    setJustSaved(true);
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => {
      setJustSaved(false);
    }, 2000);
  };

  const openEditor = () => {
    if (isEditing) return;
    hasPushedEditorHistoryRef.current = true;
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('edit', '1');
    setSearchParams(nextParams);
  };

  const closeEditor = () => {
    if (!isEditing) return;
    if (hasPushedEditorHistoryRef.current) {
      hasPushedEditorHistoryRef.current = false;
      navigate(-1);
      return;
    }
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('edit');
    setSearchParams(nextParams, { replace: true });
  };

  const updateHighlightedDay = (dateStr: string, html: string) => {
    setHighlightedDays((prev) => {
      const next = new Set(prev);
      if (!isContentEmpty(html)) {
        next.add(dateStr);
      } else {
        next.delete(dateStr);
      }
      return next;
    });
  };

  const handleContentChange = (e: ContentEditableEvent) => {
    const newContent = e.target.value;
    setContent(newContent);
    localStorage.setItem(getStorageKey(selectedDate), newContent);
    updateHighlightedDay(selectedDateStr, newContent);
    setAllEntries(loadAllJournalEntries());
    markSaved();
  };

  const handleFlushEditorContent = (targetDate: Date, html: string) => {
    const targetDateStr = format(targetDate, 'yyyy-MM-dd');
    const storageKey = getStorageKey(targetDate);
    const currentStored = localStorage.getItem(storageKey) || '';
    if (html === currentStored) return;

    localStorage.setItem(storageKey, html);
    updateHighlightedDay(targetDateStr, html);
    setAllEntries(loadAllJournalEntries());
    if (targetDateStr === selectedDateStrRef.current) {
      setContent(html);
    }
    markSaved();
  };

  const handleDateChange = (value: Date | null) => {
    if (!value) return;
    selectedDateStrRef.current = format(value, 'yyyy-MM-dd');
    setSelectedDate(value);
    setContent(localStorage.getItem(getStorageKey(value)) || '');
    closeEditor();
    setJustSaved(false);
  };

  const rawPrompts = t('journal.prompts', { returnObjects: true });
  const prompts = Array.isArray(rawPrompts)
    ? rawPrompts.filter((p): p is string => typeof p === 'string')
    : [];

  const archivedPrayersToday = getArchivedPrayersForDate(selectedDateStr);
  const showArchivedPrayersNotice =
    !isEditing && archivedPrayersToday.length > 0 && !dismissedPrayerDates.has(selectedDateStr);

  const handleAddArchivedPrayers = () => {
    const lines = archivedPrayersToday.map((item) => `<p>${escapeHtml(item.text)}</p>`).join('');
    const nextContent = isContentEmpty(content) ? lines : `${content}${lines}`;
    setContent(nextContent);
    localStorage.setItem(getStorageKey(selectedDate), nextContent);
    updateHighlightedDay(selectedDateStr, nextContent);
    setAllEntries(loadAllJournalEntries());
    setDismissedPrayerDates((prev) => new Set(prev).add(selectedDateStr));
    markSaved();
  };

  const handleDismissPrayersNotice = () => {
    setDismissedPrayerDates((prev) => new Set(prev).add(selectedDateStr));
  };

  const dateTitle = format(selectedDate, 'PPP', { locale: dateLocale });
  const displayTitle = isToday(selectedDate) ? `${dateTitle} (${t('common.today')})` : dateTitle;

  const frostedCardSx = {
    borderRadius: 3,
    bgcolor: alpha(theme.palette.background.paper, 0.82),
    backdropFilter: 'blur(8px)',
    border: '1px solid',
    borderColor: 'divider',
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={dateLocale}>
      <Box
        sx={{
          p: { xs: 1.5, md: 0 },
          maxWidth: 'lg',
          mx: 'auto',
          height: isDesktop || isEditing ? '100%' : 'auto',
          minHeight: isDesktop || isEditing ? 0 : '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        {/* Top Segmented Calendar / Timeline Switcher */}
        {!(isEditing && !isDesktop) && (
          <Box sx={{ display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
            <Paper
              elevation={0}
              sx={{
                p: 0.5,
                borderRadius: 3,
                bgcolor: alpha(theme.palette.background.paper, 0.78),
                backdropFilter: 'blur(8px)',
                border: '1px solid',
                borderColor: 'divider',
                display: 'inline-flex',
              }}
            >
              <Box
                role="group"
                aria-label={t('journal.viewMode')}
                sx={{ display: 'flex', gap: 0.5 }}
              >
                <Button
                  size="small"
                  startIcon={<CalendarMonthOutlinedIcon fontSize="small" />}
                  onClick={() => setViewMode('calendar')}
                  aria-pressed={viewMode === 'calendar'}
                  sx={{
                    borderRadius: 2.5,
                    px: 2,
                    py: 0.5,
                    textTransform: 'none',
                    fontWeight: 600,
                    bgcolor: viewMode === 'calendar' ? 'primary.main' : 'transparent',
                    color: viewMode === 'calendar' ? 'primary.contrastText' : 'text.secondary',
                    '&:hover': {
                      bgcolor:
                        viewMode === 'calendar'
                          ? 'primary.dark'
                          : alpha(theme.palette.text.primary, 0.06),
                    },
                  }}
                >
                  {t('journal.calendarView')}
                </Button>
                <Button
                  size="small"
                  startIcon={<ViewAgendaOutlinedIcon fontSize="small" />}
                  onClick={() => {
                    closeEditor();
                    setViewMode('timeline');
                  }}
                  aria-pressed={viewMode === 'timeline'}
                  sx={{
                    borderRadius: 2.5,
                    px: 2,
                    py: 0.5,
                    textTransform: 'none',
                    fontWeight: 600,
                    bgcolor: viewMode === 'timeline' ? 'primary.main' : 'transparent',
                    color: viewMode === 'timeline' ? 'primary.contrastText' : 'text.secondary',
                    '&:hover': {
                      bgcolor:
                        viewMode === 'timeline'
                          ? 'primary.dark'
                          : alpha(theme.palette.text.primary, 0.06),
                    },
                  }}
                >
                  {t('journal.timelineView')}
                </Button>
              </Box>
            </Paper>
          </Box>
        )}

        {viewMode === 'timeline' ? (
          <JournalTimeline
            entries={allEntries}
            dateLocale={dateLocale}
            onSelectEntry={(date) => {
              handleDateChange(date);
              setViewMode('calendar');
            }}
          />
        ) : (
          <Box
            sx={{
              display: 'flex',
              flexDirection: isDesktop ? 'row' : 'column',
              flexGrow: 1,
              minHeight: 0,
              gap: isDesktop ? 3 : 2,
            }}
          >
            {/* Mobile Week Strip */}
            {!isDesktop && !isEditing && (
              <MobileWeekStrip
                selectedDate={selectedDate}
                onSelectDate={handleDateChange}
                highlightedDays={highlightedDays}
                dateLocale={dateLocale}
              />
            )}

            {/* Main Journal Card */}
            <Box
              sx={{
                flexGrow: 1,
                minWidth: 0,
                minHeight: isDesktop || isEditing ? 0 : 280,
                display: 'flex',
                flexDirection: 'column',
                height: isDesktop || isEditing ? '100%' : 'auto',
              }}
            >
              <Paper
                elevation={1}
                sx={{
                  ...frostedCardSx,
                  flexGrow: 1,
                  minHeight: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                }}
              >
                {/* Day Header */}
                <Box
                  sx={{
                    px: 2,
                    py: 1.25,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    flexShrink: 0,
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 0 }}>
                    {isEditing ? (
                      <IconButton onClick={closeEditor} size="small" aria-label={t('common.back')}>
                        <ArrowBackIcon fontSize="small" />
                      </IconButton>
                    ) : (
                      <IconButton
                        onClick={() => handleDateChange(subDays(selectedDate, 1))}
                        size="small"
                        aria-label={t('journal.previousDay')}
                      >
                        <ChevronLeftIcon fontSize="small" />
                      </IconButton>
                    )}

                    <Typography
                      variant="h6"
                      component="h2"
                      noWrap
                      sx={{ fontSize: { xs: '1rem', sm: '1.15rem' } }}
                    >
                      {displayTitle}
                    </Typography>

                    {!isEditing && (
                      <IconButton
                        onClick={() => handleDateChange(addDays(selectedDate, 1))}
                        size="small"
                        aria-label={t('journal.nextDay')}
                      >
                        <ChevronRightIcon fontSize="small" />
                      </IconButton>
                    )}
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                    {!isEditing && !isToday(selectedDate) && (
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => handleDateChange(new Date())}
                        sx={{ textTransform: 'none', borderRadius: 999, minWidth: 'auto', px: 1.5 }}
                      >
                        {t('common.today')}
                      </Button>
                    )}

                    {isEditing && (
                      <>
                        {justSaved && (
                          <Box
                            sx={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 0.5,
                              color: 'text.secondary',
                            }}
                          >
                            <CheckCircleOutlineIcon fontSize="small" color="primary" />
                            <Typography variant="caption">{t('journal.saved')}</Typography>
                          </Box>
                        )}
                        <Button
                          size="small"
                          variant="contained"
                          onClick={closeEditor}
                          sx={{ textTransform: 'none', borderRadius: 999 }}
                        >
                          {t('common.done')}
                        </Button>
                      </>
                    )}
                  </Box>
                </Box>

                {/* Answered Prayers Banner */}
                {showArchivedPrayersNotice && (
                  <Box
                    sx={{
                      px: 2,
                      py: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1,
                      flexWrap: 'wrap',
                      bgcolor: alpha(theme.palette.primary.main, 0.08),
                      borderBottom: '1px solid',
                      borderColor: 'divider',
                      flexShrink: 0,
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <VolunteerActivismOutlinedIcon
                        fontSize="small"
                        color="primary"
                        aria-hidden="true"
                      />
                      <Typography variant="body2">
                        {t('journal.archivedPrayersNotice', {
                          count: archivedPrayersToday.length,
                        })}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Button
                        size="small"
                        onClick={handleAddArchivedPrayers}
                        sx={{ textTransform: 'none', fontWeight: 600 }}
                      >
                        {t('journal.addToJournal')}
                      </Button>
                      <IconButton
                        size="small"
                        onClick={handleDismissPrayersNotice}
                        aria-label={t('common.dismiss')}
                      >
                        <CloseIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  </Box>
                )}

                {/* Editor or Reading View */}
                <Box
                  sx={{
                    p: isDesktop ? 2 : isEditing ? 1 : 1.5,
                    flexGrow: 1,
                    minHeight: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                  }}
                >
                  {isEditing ? (
                    <TextEditor
                      key={selectedDateStr}
                      content={content}
                      onChange={handleContentChange}
                      onFlush={(html) => handleFlushEditorContent(selectedDate, html)}
                      theme={theme}
                    />
                  ) : (
                    <JournalView content={content} onEdit={openEditor} prompts={prompts} />
                  )}
                </Box>
              </Paper>
            </Box>

            {/* Desktop Calendar Sidebar */}
            {isDesktop && (
              <Box sx={{ width: 350, flexShrink: 0 }}>
                <Paper elevation={1} sx={{ ...frostedCardSx, p: 0, overflow: 'hidden' }}>
                  <DateCalendar
                    value={selectedDate}
                    onChange={handleDateChange}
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
                </Paper>
              </Box>
            )}
          </Box>
        )}
      </Box>
    </LocalizationProvider>
  );
};

export default GratitudeJournal;
