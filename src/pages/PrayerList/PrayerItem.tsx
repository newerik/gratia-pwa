import { useState } from 'react';
import {
  Box,
  Checkbox,
  IconButton,
  InputBase,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Tooltip,
  Typography,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import DriveFileMoveOutlinedIcon from '@mui/icons-material/DriveFileMoveOutlined';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { alpha, useTheme } from '@mui/material/styles';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useDateLocale } from '@/hooks';
import type { PrayerItem as PrayerItemType } from './types';

interface ListMeta {
  id: string;
  name: string;
  color?: string;
}

interface PrayerItemProps {
  item: PrayerItemType;
  onChange: (id: string, text: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  isArchivedView?: boolean;
  isDragging?: boolean;
  listBadge?: { name: string; color?: string };
  moveTargets?: ListMeta[];
  onMove?: (itemId: string, targetListId: string) => void;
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
  listBadge,
  moveTargets,
  onMove,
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
  const [moveMenuAnchor, setMoveMenuAnchor] = useState<HTMLElement | null>(null);

  const hasValidDate = typeof item.createdAt === 'number' && !Number.isNaN(item.createdAt);
  const formattedDate = hasValidDate ? format(item.createdAt, 'PP', { locale: dateLocale }) : null;
  const canMove = Boolean(moveTargets && moveTargets.length > 0 && onMove);
  const showActions = isFocused || isHovered || Boolean(moveMenuAnchor);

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
        {(formattedDate || listBadge) && (
          <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, mt: 0.25 }}>
            {formattedDate && (
              <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.3 }}>
                {formattedDate}
              </Typography>
            )}
            {listBadge && (
              <Box
                component="span"
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.5,
                  px: 0.75,
                  py: 0.125,
                  borderRadius: 999,
                  fontSize: '0.7rem',
                  fontWeight: 500,
                  lineHeight: 1.4,
                  color: 'text.secondary',
                  bgcolor: alpha(theme.palette.text.primary, 0.06),
                }}
              >
                <Box
                  component="span"
                  sx={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    bgcolor: listBadge.color || 'primary.main',
                    flexShrink: 0,
                  }}
                />
                {listBadge.name}
              </Box>
            )}
          </Box>
        )}
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25, mt: 0.25 }}>
        {canMove && (
          <>
            <Tooltip title={t('prayerList.moveToList')}>
              <IconButton
                size="small"
                onClick={(e) => setMoveMenuAnchor(e.currentTarget)}
                aria-label={t('prayerList.moveToList')}
                sx={{
                  opacity: showActions ? 1 : 0,
                  transition: 'opacity 0.2s',
                  '&:focus-visible': {
                    opacity: 1,
                  },
                  '@media (hover: none)': {
                    opacity: 0.7,
                  },
                }}
              >
                <DriveFileMoveOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Menu
              anchorEl={moveMenuAnchor}
              open={Boolean(moveMenuAnchor)}
              onClose={() => setMoveMenuAnchor(null)}
            >
              {moveTargets?.map((target) => (
                <MenuItem
                  key={target.id}
                  onClick={() => {
                    setMoveMenuAnchor(null);
                    onMove?.(item.id, target.id);
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 28 }}>
                    <Box
                      sx={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        bgcolor: target.color || 'primary.main',
                      }}
                    />
                  </ListItemIcon>
                  <ListItemText>{target.name}</ListItemText>
                </MenuItem>
              ))}
            </Menu>
          </>
        )}

        <Tooltip title={t('common.delete')}>
          <IconButton
            size="small"
            onClick={() => onDelete(item.id)}
            aria-label={t('common.delete')}
            sx={{
              opacity: showActions ? 1 : 0,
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
      </Box>
    </Paper>
  );
};

export default PrayerItem;
