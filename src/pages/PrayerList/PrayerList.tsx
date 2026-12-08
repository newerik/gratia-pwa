import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  IconButton,
  Paper,
  Snackbar,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import type { SnackbarCloseReason } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined';
import VolunteerActivismOutlinedIcon from '@mui/icons-material/VolunteerActivismOutlined';
import { alpha, useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { v4 as uuidv4 } from 'uuid';
import type { PrayerItem as PrayerItemType } from './types';
import PrayerItem from './PrayerItem';

const STORAGE_KEY = 'gratia_prayer_items';

type TabValue = 'active' | 'archived';

interface UndoAction {
  type: 'archive' | 'restore' | 'delete';
  item: PrayerItemType;
  index: number;
}

const PrayerList = () => {
  const { t } = useTranslation();
  const theme = useTheme();

  const [items, setItems] = useState<PrayerItemType[]>(() => {
    const storedItems = localStorage.getItem(STORAGE_KEY);
    if (storedItems) {
      try {
        return JSON.parse(storedItems);
      } catch (error) {
        console.error('Failed to parse prayer items:', error);
      }
    }
    return [];
  });
  const [activeTab, setActiveTab] = useState<TabValue>('active');
  const [newItemText, setNewItemText] = useState('');
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [undoAction, setUndoAction] = useState<UndoAction | null>(null);
  const [snackbarOpen, setSnackbarOpen] = useState(false);

  // Save to local storage whenever items change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const activeItems = items.filter((i) => !i.isArchived);
  const archivedItems = items.filter((i) => i.isArchived);

  const handleAddItem = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newItemText.trim();
    if (!trimmed) return;

    const newItem: PrayerItemType = {
      id: uuidv4(),
      text: trimmed,
      isArchived: false,
      order: items.length,
      createdAt: Date.now(),
    };

    setItems([...items, newItem]);
    setNewItemText('');
  };

  const handleToggle = (id: string) => {
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return;

    const target = items[index];
    setItems(
      items.map((item) => (item.id === id ? { ...item, isArchived: !item.isArchived } : item))
    );
    setUndoAction({
      type: target.isArchived ? 'restore' : 'archive',
      item: target,
      index,
    });
    setSnackbarOpen(true);
  };

  const handleDelete = (id: string) => {
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return;

    const target = items[index];
    setItems(items.filter((item) => item.id !== id));
    setUndoAction({
      type: 'delete',
      item: target,
      index,
    });
    setSnackbarOpen(true);
  };

  const handleUndo = () => {
    if (!undoAction) return;

    if (undoAction.type === 'delete') {
      setItems((prev) => {
        const next = [...prev];
        const insertAt = Math.min(undoAction.index, next.length);
        next.splice(insertAt, 0, undoAction.item);
        return next;
      });
    } else {
      setItems((prev) =>
        prev.map((item) =>
          item.id === undoAction.item.id
            ? { ...item, isArchived: undoAction.item.isArchived }
            : item
        )
      );
    }

    setSnackbarOpen(false);
    setUndoAction(null);
  };

  const handleSnackbarClose = (
    _event: React.SyntheticEvent | Event | null,
    reason: SnackbarCloseReason
  ) => {
    if (reason === 'clickaway') return;
    setSnackbarOpen(false);
  };

  const handleTextChange = (id: string, text: string) => {
    setItems(items.map((item) => (item.id === id ? { ...item, text } : item)));
  };

  // DnD Handlers
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, id: string) => {
    setDraggedItemId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>, targetId: string) => {
    e.preventDefault();
    if (!draggedItemId || draggedItemId === targetId) return;

    const sourceIndex = items.findIndex((i) => i.id === draggedItemId);
    const targetIndex = items.findIndex((i) => i.id === targetId);

    if (sourceIndex === -1 || targetIndex === -1) return;

    const newItems = [...items];
    const [movedItem] = newItems.splice(sourceIndex, 1);
    newItems.splice(targetIndex, 0, movedItem);
    setItems(newItems);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDraggedItemId(null);
  };

  const snackbarMessage =
    undoAction?.type === 'archive'
      ? t('prayerList.itemArchived')
      : undoAction?.type === 'restore'
        ? t('prayerList.itemRestored')
        : undoAction?.type === 'delete'
          ? t('prayerList.itemDeleted')
          : '';

  const renderTabLabel = (label: string, count: number, isSelected: boolean) => (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
      <span>{label}</span>
      <Box
        component="span"
        sx={{
          px: 1,
          py: 0.125,
          borderRadius: 999,
          fontSize: '0.75rem',
          fontWeight: 600,
          lineHeight: 1.5,
          bgcolor: isSelected
            ? alpha(theme.palette.primary.contrastText, 0.22)
            : alpha(theme.palette.text.primary, 0.08),
          color: 'inherit',
        }}
      >
        {count}
      </Box>
    </Box>
  );

  const visibleItems = activeTab === 'active' ? activeItems : archivedItems;

  return (
    <Box sx={{ p: 2, maxWidth: 'md', mx: 'auto' }}>
      {/* Segmented Active / Archived Tabs */}
      <Paper
        elevation={0}
        sx={{
          p: 0.5,
          mb: 2.5,
          borderRadius: 3,
          bgcolor: alpha(theme.palette.background.paper, 0.78),
          backdropFilter: 'blur(8px)',
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Tabs
          value={activeTab}
          onChange={(_e, nextValue: TabValue) => setActiveTab(nextValue)}
          variant="fullWidth"
          slotProps={{ indicator: { sx: { display: 'none' } } }}
          sx={{
            minHeight: 40,
            '& .MuiTabs-flexContainer': {
              gap: 0.5,
            },
            '& .MuiTab-root': {
              borderRadius: 2.5,
              minHeight: 40,
              textTransform: 'none',
              fontWeight: 500,
              color: 'text.secondary',
              transition: 'background-color 0.2s, color 0.2s',
              '&.Mui-selected': {
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
              },
            },
          }}
        >
          <Tab
            value="active"
            label={renderTabLabel(
              t('prayerList.activeTab'),
              activeItems.length,
              activeTab === 'active'
            )}
          />
          <Tab
            value="archived"
            label={renderTabLabel(
              t('prayerList.archivedTab'),
              archivedItems.length,
              activeTab === 'archived'
            )}
          />
        </Tabs>
      </Paper>

      {/* Add Item Bar */}
      {activeTab === 'active' && (
        <Paper
          component="form"
          onSubmit={handleAddItem}
          elevation={1}
          sx={{
            px: 1.5,
            py: 0.75,
            mb: 2.5,
            borderRadius: 3,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            bgcolor: alpha(theme.palette.background.paper, 0.9),
            backdropFilter: 'blur(8px)',
            border: '1px solid',
            borderColor: 'divider',
            transition: 'border-color 0.2s',
            '&:focus-within': {
              borderColor: 'primary.main',
            },
          }}
        >
          <TextField
            fullWidth
            placeholder={t('prayerList.placeholder')}
            variant="standard"
            slotProps={{ input: { disableUnderline: true } }}
            value={newItemText}
            onChange={(e) => setNewItemText(e.target.value)}
          />
          <IconButton
            type="submit"
            disabled={!newItemText.trim()}
            aria-label={t('prayerList.addItem')}
            sx={{
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              '&:hover': {
                bgcolor: 'primary.dark',
              },
              '&.Mui-disabled': {
                bgcolor: 'action.disabledBackground',
                color: 'action.disabled',
              },
            }}
          >
            <AddIcon />
          </IconButton>
        </Paper>
      )}

      {/* Items List or Empty State */}
      {visibleItems.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: 4,
            borderRadius: 3,
            textAlign: 'center',
            bgcolor: alpha(theme.palette.background.paper, 0.72),
            backdropFilter: 'blur(6px)',
            border: '1px solid',
            borderColor: alpha(theme.palette.divider, 0.7),
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 1.5,
          }}
        >
          {activeTab === 'active' ? (
            <VolunteerActivismOutlinedIcon
              sx={{ fontSize: 40, color: 'text.disabled' }}
              aria-hidden="true"
            />
          ) : (
            <ArchiveOutlinedIcon sx={{ fontSize: 40, color: 'text.disabled' }} aria-hidden="true" />
          )}
          <Typography color="text.secondary">
            {activeTab === 'active' ? t('prayerList.emptyActive') : t('prayerList.emptyArchived')}
          </Typography>
        </Paper>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {visibleItems.map((item) => (
            <PrayerItem
              key={item.id}
              item={item}
              onChange={handleTextChange}
              onToggle={handleToggle}
              onDelete={handleDelete}
              isArchivedView={activeTab === 'archived'}
              isDragging={draggedItemId === item.id}
              onDragStart={(e) => handleDragStart(e, item.id)}
              onDragOver={(e) => handleDragOver(e, item.id)}
              onDrop={handleDrop}
              onDragEnd={() => setDraggedItemId(null)}
            />
          ))}
        </Box>
      )}

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={4000}
        onClose={handleSnackbarClose}
        message={snackbarMessage}
        action={
          <Button color="inherit" size="small" onClick={handleUndo}>
            {t('prayerList.undo')}
          </Button>
        }
      />
    </Box>
  );
};

export default PrayerList;
