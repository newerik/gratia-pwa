import { useEffect, useState } from 'react';
import { Box, Button, Paper, Typography } from '@mui/material';
import { alpha, keyframes, useTheme } from '@mui/material/styles';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import EditIcon from '@mui/icons-material/Edit';
import { useTranslation } from 'react-i18next';
import { isContentEmpty } from '@/utils/textUtils';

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
  const promptsCount = prompts?.length ?? 0;

  useEffect(() => {
    if (!isEmpty || promptsCount <= 1) return;
    const timer = window.setInterval(() => {
      setPromptIndex((prev) => (prev + 1) % promptsCount);
    }, 5000);
    return () => {
      window.clearInterval(timer);
    };
  }, [isEmpty, promptsCount]);

  const safeIndex = promptsCount > 0 ? promptIndex % promptsCount : 0;
  const activePrompt = prompts && promptsCount > 0 ? prompts[safeIndex] : undefined;

  if (isEmpty) {
    return (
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
    );
  }

  return (
    <Box
      onClick={onEdit}
      sx={{
        position: 'relative',
        height: '100%',
        overflowY: 'auto',
        cursor: 'pointer',
        borderRadius: 2,
        p: 1.5,
        transition: 'background-color 0.2s',
        '&:hover': {
          bgcolor: 'action.hover',
        },
      }}
    >
      <div
        dangerouslySetInnerHTML={{ __html: content }}
        style={{
          fontFamily: theme.typography.fontFamily,
          lineHeight: 1.6,
        }}
      />
    </Box>
  );
};

export default JournalView;
