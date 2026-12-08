import { useState } from 'react';
import { Box, Checkbox, IconButton, InputBase, Paper, Tooltip, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { alpha, useTheme } from '@mui/material/styles';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useDateLocale } from '@/hooks';
import type { PrayerItem as PrayerItemType } from './types';

interface PrayerItemProps {
  item: PrayerItemType;
  onChange: (id: string, text: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  isArchivedView?: boolean;
  isDragging?: boolean;
  onDragStart?: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragOver?: (e: React.DragEvent<HTMLDivElement>) => void;
  onDrop?: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragEnd?: () => void;
}

const PrayerItem = ({
  item,
  onChange,
  onToggle,
  onDelete,
  isArchivedView = false,
  isDragging = false,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: PrayerItemProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const dateLocale = useDateLocale();
  const [isFocused, setIsFocused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const hasValidDate = typeof item.createdAt === 'number' && !Number.isNaN(item.createdAt);
  const formattedDate = hasValidDate ? format(item.createdAt, 'PP', { locale: dateLocale }) : null;

  return (
    <Paper
      elevation={isFocused ? 2 : 0}
      draggable={!isArchivedView}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      sx={{
        px: 1.25,
        py: 1,
        display: 'flex',
        alignItems: 'flex-start',
        gap: 1,
        borderRadius: 2,
        border: '1px solid',
        borderColor: isFocused ? 'primary.main' : alpha(theme.palette.divider, 0.7),
        bgcolor: isFocused ? 'background.paper' : alpha(theme.palette.background.paper, 0.82),
        backdropFilter: 'blur(6px)',
        opacity: isDragging ? 0.5 : 1,
        transition: 'background-color 0.2s, border-color 0.2s, box-shadow 0.2s, opacity 0.2s',
        '&:hover': {
          bgcolor: isFocused ? 'background.paper' : alpha(theme.palette.background.paper, 0.94),
        },
        cursor: !isArchivedView ? 'grab' : 'default',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {!isArchivedView && (
        <Box
          sx={{
            color: 'text.disabled',
            display: 'flex',
            alignItems: 'center',
            mt: 0.75,
            cursor: 'grab',
            touchAction: 'none',
            visibility: isHovered || isFocused ? 'visible' : 'hidden',
            '@media (hover: none)': {
              visibility: 'visible',
            },
          }}
        >
          <DragIndicatorIcon fontSize="small" />
        </Box>
      )}

      <Checkbox
        checked={item.isArchived}
        onChange={() => onToggle(item.id)}
        color="primary"
        icon={<RadioButtonUncheckedIcon />}
        checkedIcon={<CheckCircleIcon />}
        slotProps={{
          input: {
            'aria-label': item.isArchived
              ? t('prayerList.restoreItem')
              : t('prayerList.archiveItem'),
          },
        }}
        sx={{ p: 0.5, mt: 0.125 }}
      />

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <InputBase
          fullWidth
          multiline
          value={item.text}
          onChange={(e) => onChange(item.id, e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          sx={{
            py: 0.25,
            textDecoration: item.isArchived ? 'line-through' : 'none',
            color: item.isArchived ? 'text.secondary' : 'text.primary',
          }}
        />
        {formattedDate && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block', lineHeight: 1.3 }}
          >
            {formattedDate}
          </Typography>
        )}
      </Box>

      <Tooltip title={t('common.delete')}>
        <IconButton
          size="small"
          onClick={() => onDelete(item.id)}
          aria-label={t('common.delete')}
          sx={{
            mt: 0.25,
            opacity: isFocused || isHovered ? 1 : 0,
            transition: 'opacity 0.2s',
            '&:focus-visible': {
              opacity: 1,
            },
            '@media (hover: none)': {
              opacity: 0.7,
            },
          }}
        >
          <DeleteOutlineIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Paper>
  );
};

export default PrayerItem;
