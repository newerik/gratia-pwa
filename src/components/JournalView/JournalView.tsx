import { useEffect, useRef, useState } from 'react';
import { Box, Button, IconButton, Paper, Snackbar, Typography } from '@mui/material';
import { alpha, keyframes, useTheme } from '@mui/material/styles';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import EditIcon from '@mui/icons-material/Edit';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { useTranslation } from 'react-i18next';
import { copyTextToClipboard, htmlToPlainText, isContentEmpty } from '@/utils/textUtils';

const LONG_PRESS_DELAY_MS = 500;
const LONG_PRESS_MOVE_THRESHOLD_PX = 10;

const slideInPrompt = keyframes`
  0% {
    opacity: 0;
    transform: translateX(28px);
  }
  100% {
    opacity: 1;
    transform: translateX(0);
  }
`;

export interface JournalViewProps {
  content: string;
  onEdit: () => void;
  prompts?: string[];
}

const JournalView = ({ content, onEdit, prompts }: JournalViewProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const isEmpty = isContentEmpty(content);
  const [promptIndex, setPromptIndex] = useState(0);
  const [copyFeedback, setCopyFeedback] = useState<{ open: boolean; message: string }>({
    open: false,
    message: '',
  });
  const promptsCount = prompts?.length ?? 0;

  const longPressTimerRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const didLongPressRef = useRef(false);
  const lastFeedbackRef = useRef('');

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pointerStartRef.current = null;
  };

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isEmpty || promptsCount <= 1) return;
    const timer = window.setInterval(() => {
      setPromptIndex((prev) => (prev + 1) % promptsCount);
    }, 5000);
    return () => {
      window.clearInterval(timer);
    };
  }, [isEmpty, promptsCount]);

  const showCopySnackbar = (baseMessage: string) => {
    const message = baseMessage === lastFeedbackRef.current ? `${baseMessage}\u00A0` : baseMessage;
    lastFeedbackRef.current = message;
    setCopyFeedback({ open: true, message });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) {
      return;
    }
    didLongPressRef.current = false;
    clearLongPressTimer();
    pointerStartRef.current = { x: e.clientX, y: e.clientY };

    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      pointerStartRef.current = null;
      didLongPressRef.current = true;
      navigator.vibrate?.(30);

      const plainText = htmlToPlainText(content);
      void copyTextToClipboard(plainText).then((copied) => {
        showCopySnackbar(copied ? t('journal.copiedToClipboard') : t('journal.copyFailed'));
      });
    }, LONG_PRESS_DELAY_MS);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (longPressTimerRef.current === null || !pointerStartRef.current) {
      return;
    }
    const distance = Math.hypot(
      e.clientX - pointerStartRef.current.x,
      e.clientY - pointerStartRef.current.y
    );
    if (distance > LONG_PRESS_MOVE_THRESHOLD_PX) {
      clearLongPressTimer();
    }
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    if (didLongPressRef.current || longPressTimerRef.current !== null) {
      e.preventDefault();
    }
  };

  const handleContentClick = () => {
    if (didLongPressRef.current) {
      didLongPressRef.current = false;
      return;
    }
    onEdit();
  };

  const safeIndex = promptsCount > 0 ? promptIndex % promptsCount : 0;
  const activePrompt = prompts && promptsCount > 0 ? prompts[safeIndex] : undefined;

  return (
    <>
      {isEmpty ? (
        <Box
          sx={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 2.5,
            p: 2,
          }}
        >
          <Button variant="contained" color="primary" startIcon={<EditIcon />} onClick={onEdit}>
            {t('journal.noEntries')}
          </Button>

          {activePrompt && (
            <Paper
              elevation={0}
              sx={{
                px: 2.5,
                py: 1.75,
                maxWidth: 400,
                width: '100%',
                borderRadius: 2.5,
                bgcolor: alpha(theme.palette.background.paper, 0.72),
                border: '1px solid',
                borderColor: alpha(theme.palette.divider, 0.8),
                textAlign: 'center',
                overflow: 'hidden',
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 0.75,
                  mb: 0.75,
                }}
              >
                <AutoAwesomeOutlinedIcon sx={{ fontSize: 16 }} color="primary" aria-hidden="true" />
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  {t('journal.promptTitle')}
                </Typography>
              </Box>

              <Box
                sx={{
                  minHeight: 44,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                <Typography
                  key={safeIndex}
                  variant="body2"
                  color="text.primary"
                  sx={{
                    animation: `${slideInPrompt} 500ms cubic-bezier(0.22, 1, 0.36, 1)`,
                    '@media (prefers-reduced-motion: reduce)': {
                      animation: 'none',
                    },
                  }}
                >
                  {activePrompt}
                </Typography>
              </Box>
            </Paper>
          )}
        </Box>
      ) : (
        <Box sx={{ position: 'relative', height: '100%', minHeight: 0 }}>
          <IconButton
            size="small"
            onClick={onEdit}
            aria-label={t('common.edit')}
            title={t('common.edit')}
            sx={{
              position: 'absolute',
              top: 6,
              right: 6,
              zIndex: 1,
              minWidth: 32,
              minHeight: 32,
              bgcolor: alpha(theme.palette.background.paper, 0.72),
              backdropFilter: 'blur(4px)',
              '&:hover': {
                bgcolor: alpha(theme.palette.background.paper, 0.92),
              },
            }}
          >
            <EditOutlinedIcon fontSize="small" aria-hidden="true" />
          </IconButton>

          <Box
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={clearLongPressTimer}
            onPointerCancel={clearLongPressTimer}
            onPointerLeave={clearLongPressTimer}
            onContextMenu={handleContextMenu}
            onClick={handleContentClick}
            sx={{
              height: '100%',
              overflowY: 'auto',
              cursor: 'pointer',
              borderRadius: 2,
              p: 1.5,
              pr: 5.5,
              userSelect: 'none',
              WebkitUserSelect: 'none',
              WebkitTouchCallout: 'none',
              transition: 'background-color 0.2s',
              '&:hover': {
                bgcolor: 'action.hover',
              },
            }}
          >
            <Box
              dangerouslySetInnerHTML={{ __html: content }}
              sx={{
                fontFamily: theme.typography.fontFamily,
                lineHeight: 1.6,
                '& p': { mt: 0, mb: 1 },
                '& p:last-child': { mb: 0 },
                '& ul, & ol': { mt: 0, mb: 1, pl: 3 },
                '& ul:last-child, & ol:last-child': { mb: 0 },
              }}
            />
          </Box>
        </Box>
      )}

      <Snackbar
        open={copyFeedback.open}
        autoHideDuration={2500}
        onClose={() => setCopyFeedback((prev) => ({ ...prev, open: false }))}
        message={copyFeedback.message}
      />
    </>
  );
};

export default JournalView;
