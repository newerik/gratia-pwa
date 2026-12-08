import { useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import { useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { HEADER_COLORS } from '@/types/theme';

interface ListDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialName: string;
  initialColor?: string;
  onClose: () => void;
  onSave: (name: string, color?: string) => void;
}

const ListDialog = ({
  open,
  mode,
  initialName,
  initialColor,
  onClose,
  onSave,
}: ListDialogProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const [name, setName] = useState(initialName);
  const [color, setColor] = useState<string | undefined>(initialColor);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave(trimmed, color);
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle>
          {mode === 'create' ? t('prayerList.newList') : t('prayerList.editList')}
        </DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <TextField
            autoFocus
            fullWidth
            margin="dense"
            label={t('prayerList.listName')}
            placeholder={t('prayerList.listNamePlaceholder')}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <Box>
            <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
              {t('prayerList.listColor')}
            </Typography>
            <Box
              role="group"
              aria-label={t('prayerList.listColor')}
              sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}
            >
              <Tooltip title={t('prayerList.defaultColor')}>
                <IconButton
                  onClick={() => setColor(undefined)}
                  aria-label={t('prayerList.defaultColor')}
                  aria-pressed={color === undefined}
                  sx={{
                    width: 32,
                    height: 32,
                    p: 0,
                    border: '2px dashed',
                    borderColor: 'primary.main',
                    bgcolor: 'transparent',
                    outline: color === undefined ? '2px solid' : 'none',
                    outlineColor: 'text.primary',
                    outlineOffset: '2px',
                  }}
                >
                  {color === undefined && (
                    <CheckIcon sx={{ fontSize: 16, color: 'primary.main' }} />
                  )}
                </IconButton>
              </Tooltip>

              {Object.entries(HEADER_COLORS).map(([key, hex]) => {
                const isSelected = color === hex;
                const label = t(`settings.colors.${key.toLowerCase()}`);
                return (
                  <Tooltip key={key} title={label}>
                    <IconButton
                      onClick={() => setColor(hex)}
                      aria-label={label}
                      aria-pressed={isSelected}
                      sx={{
                        width: 32,
                        height: 32,
                        p: 0,
                        bgcolor: hex,
                        '&:hover': { bgcolor: hex, opacity: 0.9 },
                        border: '1px solid rgba(0, 0, 0, 0.14)',
                        outline: isSelected ? '2px solid' : 'none',
                        outlineColor: 'text.primary',
                        outlineOffset: '2px',
                      }}
                    >
                      {isSelected && (
                        <CheckIcon
                          sx={{ fontSize: 16, color: theme.palette.getContrastText(hex) }}
                        />
                      )}
                    </IconButton>
                  </Tooltip>
                );
              })}
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained" disabled={!name.trim()}>
            {mode === 'create' ? t('common.create') : t('common.save')}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
};

export default ListDialog;
