import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Snackbar,
  TextField,
  Typography,
} from '@mui/material';
import type { SnackbarCloseReason } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import VolunteerActivismOutlinedIcon from '@mui/icons-material/VolunteerActivismOutlined';
import { alpha, useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { v4 as uuidv4 } from 'uuid';
import { ALL_LISTS_ID, DEFAULT_LIST_ID } from './types';
import type { PrayerItem as PrayerItemType, PrayerListGroup } from './types';
import ListDialog from './ListDialog';
import PrayerItem from './PrayerItem';

const STORAGE_KEY = 'gratia_prayer_items';
const LISTS_STORAGE_KEY = 'gratia_prayer_lists';
const SELECTED_LIST_KEY = 'gratia_selected_prayer_list';

type UndoAction =
  | { type: 'archive' | 'restore'; item: PrayerItemType }
  | { type: 'delete'; item: PrayerItemType; index: number }
  | { type: 'move'; item: PrayerItemType; fromListId: string; toListName: string }
  | {
      type: 'deleteList';
      list: PrayerListGroup;
      movedItemIds: string[];
      fallbackListId: string;
    };

function loadInitialLists(): PrayerListGroup[] {
  const stored = localStorage.getItem(LISTS_STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch (error) {
      console.error('Failed to parse prayer lists:', error);
    }
  }
  return [{ id: DEFAULT_LIST_ID, name: '', order: 0, createdAt: Date.now() }];
}

function loadInitialItems(validLists: PrayerListGroup[]): PrayerItemType[] {
  const fallbackListId = validLists[0].id;
  const validListIds = new Set(validLists.map((l) => l.id));
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return [];

  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item: PrayerItemType) => ({
      ...item,
      listId: item.listId && validListIds.has(item.listId) ? item.listId : fallbackListId,
    }));
  } catch (error) {
    console.error('Failed to parse prayer items:', error);
    return [];
  }
}

function loadInitialSelectedListId(validLists: PrayerListGroup[]): string {
  const stored = localStorage.getItem(SELECTED_LIST_KEY);
  if (stored === ALL_LISTS_ID && validLists.length > 1) {
    return ALL_LISTS_ID;
  }
  if (stored && validLists.some((l) => l.id === stored)) {
    return stored;
  }
  return validLists[0].id;
}

const PrayerList = () => {
  const { t } = useTranslation();
  const theme = useTheme();

  const [initialLists] = useState<PrayerListGroup[]>(loadInitialLists);
  const [lists, setLists] = useState<PrayerListGroup[]>(initialLists);
  const [items, setItems] = useState<PrayerItemType[]>(() => loadInitialItems(initialLists));
  const [selectedListId, setSelectedListId] = useState<string>(() =>
    loadInitialSelectedListId(initialLists)
  );
  const [showArchived, setShowArchived] = useState(false);
  const [newItemText, setNewItemText] = useState('');
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dropTargetListId, setDropTargetListId] = useState<string | null>(null);
  const [undoAction, setUndoAction] = useState<UndoAction | null>(null);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [listMenuAnchor, setListMenuAnchor] = useState<HTMLElement | null>(null);
  const [listDialogState, setListDialogState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    listId?: string;
    initialName: string;
    initialColor?: string;
    key: number;
  }>({
    open: false,
    mode: 'create',
    initialName: '',
    key: 0,
  });

  useEffect(() => {
    localStorage.setItem(LISTS_STORAGE_KEY, JSON.stringify(lists));
  }, [lists]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem(SELECTED_LIST_KEY, selectedListId);
  }, [selectedListId]);

  const getListDisplayName = (list: PrayerListGroup) => {
    if (list.id === DEFAULT_LIST_ID && !list.name.trim()) {
      return t('prayerList.defaultListName');
    }
    return list.name;
  };

  const defaultListId = lists.find((l) => l.id === DEFAULT_LIST_ID)?.id ?? lists[0].id;
  const isAllView = selectedListId === ALL_LISTS_ID && lists.length > 1;
  const currentList = isAllView
    ? undefined
    : (lists.find((l) => l.id === selectedListId) ?? lists[0]);

  const listById = new Map(lists.map((l) => [l.id, l]));

  const scopedItems = isAllView
    ? items
    : items.filter((item) => item.listId === (currentList?.id ?? defaultListId));
  const activeScopedItems = scopedItems.filter((item) => !item.isArchived);
  const archivedScopedItems = scopedItems.filter((item) => item.isArchived);
  const visibleItems = showArchived ? archivedScopedItems : activeScopedItems;

  const totalActiveCount = items.filter((i) => !i.isArchived).length;

  const handleSelectList = (nextListId: string) => {
    setSelectedListId(nextListId);
    setShowArchived(false);
  };

  const handleAddItem = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newItemText.trim();
    if (!trimmed) return;

    const targetListId = isAllView ? defaultListId : (currentList?.id ?? defaultListId);
    const newItem: PrayerItemType = {
      id: uuidv4(),
      text: trimmed,
      isArchived: false,
      order: items.length,
      createdAt: Date.now(),
      listId: targetListId,
    };

    setItems([...items, newItem]);
    setNewItemText('');
  };

  const handleToggle = (id: string) => {
    const target = items.find((item) => item.id === id);
    if (!target) return;

    setItems(
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              isArchived: !item.isArchived,
              archivedAt: !item.isArchived ? Date.now() : undefined,
            }
          : item
      )
    );
    setUndoAction({
      type: target.isArchived ? 'restore' : 'archive',
      item: target,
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

  const handleMoveItem = (itemId: string, targetListId: string) => {
    const targetItem = items.find((item) => item.id === itemId);
    const targetList = listById.get(targetListId);
    if (!targetItem || !targetList || targetItem.listId === targetListId) return;

    const fromListId = targetItem.listId;
    setItems(items.map((item) => (item.id === itemId ? { ...item, listId: targetListId } : item)));
    setUndoAction({
      type: 'move',
      item: targetItem,
      fromListId,
      toListName: getListDisplayName(targetList),
    });
    setSnackbarOpen(true);
  };

  const openCreateListDialog = () => {
    setListDialogState((prev) => ({
      open: true,
      mode: 'create',
      initialName: '',
      initialColor: undefined,
      key: prev.key + 1,
    }));
  };

  const openEditListDialog = (list: PrayerListGroup) => {
    setListMenuAnchor(null);
    setListDialogState((prev) => ({
      open: true,
      mode: 'edit',
      listId: list.id,
      initialName: getListDisplayName(list),
      initialColor: list.color,
      key: prev.key + 1,
    }));
  };

  const handleSaveList = (name: string, color?: string) => {
    if (listDialogState.mode === 'create') {
      const newList: PrayerListGroup = {
        id: uuidv4(),
        name,
        color,
        order: lists.length,
        createdAt: Date.now(),
      };
      setLists([...lists, newList]);
      setSelectedListId(newList.id);
      setShowArchived(false);
    } else if (listDialogState.listId) {
      setLists(
        lists.map((list) => (list.id === listDialogState.listId ? { ...list, name, color } : list))
      );
    }
    setListDialogState((prev) => ({ ...prev, open: false }));
  };

  const handleDeleteCurrentList = () => {
    if (!currentList || lists.length <= 1) return;
    setListMenuAnchor(null);

    const remainingLists = lists.filter((l) => l.id !== currentList.id);
    const fallbackList = remainingLists.find((l) => l.id === DEFAULT_LIST_ID) ?? remainingLists[0];
    const movedItemIds = items
      .filter((item) => item.listId === currentList.id)
      .map((item) => item.id);

    setLists(remainingLists);
    if (movedItemIds.length > 0) {
      setItems(
        items.map((item) =>
          item.listId === currentList.id ? { ...item, listId: fallbackList.id } : item
        )
      );
    }
    setSelectedListId(fallbackList.id);
    setShowArchived(false);
    setUndoAction({
      type: 'deleteList',
      list: currentList,
      movedItemIds,
      fallbackListId: fallbackList.id,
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
    } else if (undoAction.type === 'move') {
      setItems((prev) =>
        prev.map((item) =>
          item.id === undoAction.item.id ? { ...item, listId: undoAction.fromListId } : item
        )
      );
    } else if (undoAction.type === 'deleteList') {
      const movedSet = new Set(undoAction.movedItemIds);
      setLists((prev) => [...prev, undoAction.list].sort((a, b) => a.order - b.order));
      if (movedSet.size > 0) {
        setItems((prev) =>
          prev.map((item) =>
            movedSet.has(item.id) ? { ...item, listId: undoAction.list.id } : item
          )
        );
      }
      setSelectedListId(undoAction.list.id);
    } else {
      setItems((prev) =>
        prev.map((item) =>
          item.id === undoAction.item.id
            ? {
                ...item,
                isArchived: undoAction.item.isArchived,
                archivedAt: undoAction.item.archivedAt,
              }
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
    setDropTargetListId(null);
  };

  const snackbarMessage =
    undoAction?.type === 'archive'
      ? t('prayerList.itemArchived')
      : undoAction?.type === 'restore'
        ? t('prayerList.itemRestored')
        : undoAction?.type === 'delete'
          ? t('prayerList.itemDeleted')
          : undoAction?.type === 'move'
            ? t('prayerList.itemMoved', { list: undoAction.toListName })
            : undoAction?.type === 'deleteList'
              ? t('prayerList.listDeleted')
              : '';

  const renderPillCount = (count: number, contrastColor?: string) => (
    <Box
      component="span"
      sx={{
        px: 0.75,
        py: 0.125,
        borderRadius: 999,
        fontSize: '0.72rem',
        fontWeight: 600,
        lineHeight: 1.4,
        bgcolor: contrastColor
          ? alpha(contrastColor, 0.2)
          : alpha(theme.palette.text.primary, 0.08),
        color: 'inherit',
      }}
    >
      {count}
    </Box>
  );

  const resolvedListsMeta = lists.map((l) => ({
    id: l.id,
    name: getListDisplayName(l),
    color: l.color,
  }));

  return (
    <Box sx={{ p: 2, maxWidth: 'md', mx: 'auto' }}>
      {/* Horizontal List Strip */}
      <Paper
        elevation={0}
        sx={{
          p: 0.75,
          mb: 2,
          borderRadius: 3,
          bgcolor: alpha(theme.palette.background.paper, 0.78),
          backdropFilter: 'blur(8px)',
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box
          role="group"
          aria-label={t('prayerList.lists')}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
            overflowX: 'auto',
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
          }}
        >
          {lists.length > 1 && (
            <Button
              size="small"
              onClick={() => handleSelectList(ALL_LISTS_ID)}
              aria-pressed={isAllView}
              sx={{
                flexShrink: 0,
                borderRadius: 2.5,
                px: 1.5,
                py: 0.625,
                minHeight: 36,
                textTransform: 'none',
                fontWeight: 600,
                gap: 0.75,
                bgcolor: isAllView ? 'primary.main' : 'transparent',
                color: isAllView ? 'primary.contrastText' : 'text.primary',
                '&:hover': {
                  bgcolor: isAllView ? 'primary.dark' : alpha(theme.palette.text.primary, 0.06),
                },
              }}
            >
              <span>{t('prayerList.allLists')}</span>
              {renderPillCount(
                totalActiveCount,
                isAllView ? theme.palette.primary.contrastText : undefined
              )}
            </Button>
          )}

          {lists.map((list) => {
            const isSelected = !isAllView && currentList?.id === list.id;
            const activeBg = list.color || theme.palette.primary.main;
            const activeContrast = theme.palette.getContrastText(activeBg);
            const activeCount = items.filter(
              (item) => item.listId === list.id && !item.isArchived
            ).length;
            const isDropTarget = dropTargetListId === list.id;

            return (
              <Button
                key={list.id}
                size="small"
                onClick={() => handleSelectList(list.id)}
                aria-pressed={isSelected}
                onDragOver={(e) => {
                  if (!draggedItemId) return;
                  e.preventDefault();
                  setDropTargetListId(list.id);
                }}
                onDragLeave={() => setDropTargetListId(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedItemId) {
                    handleMoveItem(draggedItemId, list.id);
                  }
                  setDraggedItemId(null);
                  setDropTargetListId(null);
                }}
                sx={{
                  flexShrink: 0,
                  borderRadius: 2.5,
                  px: 1.5,
                  py: 0.625,
                  minHeight: 36,
                  textTransform: 'none',
                  fontWeight: 600,
                  gap: 0.75,
                  outline: isDropTarget ? '2px solid' : 'none',
                  outlineColor: 'primary.main',
                  bgcolor: isSelected ? activeBg : 'transparent',
                  color: isSelected ? activeContrast : 'text.primary',
                  '&:hover': {
                    bgcolor: isSelected ? activeBg : alpha(theme.palette.text.primary, 0.06),
                    opacity: isSelected ? 0.94 : 1,
                  },
                }}
              >
                {list.color && (
                  <Box
                    component="span"
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: isSelected ? activeContrast : list.color,
                      flexShrink: 0,
                    }}
                  />
                )}
                <span>{getListDisplayName(list)}</span>
                {renderPillCount(activeCount, isSelected ? activeContrast : undefined)}
              </Button>
            );
          })}

          <Button
            size="small"
            startIcon={<AddIcon fontSize="small" />}
            onClick={openCreateListDialog}
            sx={{
              flexShrink: 0,
              borderRadius: 2.5,
              px: 1.5,
              py: 0.625,
              minHeight: 36,
              textTransform: 'none',
              fontWeight: 500,
              color: 'text.secondary',
              border: '1px dashed',
              borderColor: alpha(theme.palette.divider, 0.9),
              '&:hover': {
                color: 'text.primary',
                borderColor: 'primary.main',
                bgcolor: alpha(theme.palette.primary.main, 0.06),
              },
            }}
          >
            {t('prayerList.newList')}
          </Button>
        </Box>
      </Paper>

      {/* Compact List Header Bar */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          mb: 1.5,
          px: 0.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
          {currentList?.color && !isAllView && (
            <Box
              sx={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                bgcolor: currentList.color,
                flexShrink: 0,
              }}
            />
          )}
          <Typography variant="subtitle1" noWrap sx={{ fontWeight: 600 }}>
            {isAllView
              ? t('prayerList.allLists')
              : currentList
                ? getListDisplayName(currentList)
                : t('prayerList.defaultListName')}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
          <Button
            size="small"
            onClick={() => setShowArchived((prev) => !prev)}
            aria-pressed={showArchived}
            startIcon={<ArchiveOutlinedIcon fontSize="small" />}
            sx={{
              borderRadius: 999,
              px: 1.5,
              py: 0.5,
              textTransform: 'none',
              fontWeight: 500,
              gap: 0.5,
              bgcolor: showArchived ? 'primary.main' : alpha(theme.palette.background.paper, 0.72),
              color: showArchived ? 'primary.contrastText' : 'text.secondary',
              border: '1px solid',
              borderColor: showArchived ? 'primary.main' : 'divider',
              backdropFilter: 'blur(6px)',
              '&:hover': {
                bgcolor: showArchived ? 'primary.dark' : alpha(theme.palette.background.paper, 0.9),
              },
            }}
          >
            <span>{t('prayerList.archivedTab')}</span>
            {renderPillCount(
              archivedScopedItems.length,
              showArchived ? theme.palette.primary.contrastText : undefined
            )}
          </Button>

          {currentList && !isAllView && (
            <>
              <IconButton
                size="small"
                onClick={(e) => setListMenuAnchor(e.currentTarget)}
                aria-label={t('prayerList.manageList')}
                sx={{
                  bgcolor: alpha(theme.palette.background.paper, 0.72),
                  border: '1px solid',
                  borderColor: 'divider',
                  backdropFilter: 'blur(6px)',
                }}
              >
                <MoreVertIcon fontSize="small" />
              </IconButton>

              <Menu
                anchorEl={listMenuAnchor}
                open={Boolean(listMenuAnchor)}
                onClose={() => setListMenuAnchor(null)}
              >
                <MenuItem onClick={() => openEditListDialog(currentList)}>
                  <ListItemIcon>
                    <EditOutlinedIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText>{t('prayerList.editList')}</ListItemText>
                </MenuItem>
                {lists.length > 1 && (
                  <MenuItem onClick={handleDeleteCurrentList}>
                    <ListItemIcon>
                      <DeleteOutlineIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>{t('prayerList.deleteList')}</ListItemText>
                  </MenuItem>
                )}
              </Menu>
            </>
          )}
        </Box>
      </Box>

      {/* Add Item Bar */}
      {!showArchived && (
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
          {showArchived ? (
            <ArchiveOutlinedIcon sx={{ fontSize: 40, color: 'text.disabled' }} aria-hidden="true" />
          ) : (
            <VolunteerActivismOutlinedIcon
              sx={{ fontSize: 40, color: 'text.disabled' }}
              aria-hidden="true"
            />
          )}
          <Typography color="text.secondary">
            {showArchived ? t('prayerList.emptyArchived') : t('prayerList.emptyActive')}
          </Typography>
        </Paper>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {visibleItems.map((item) => {
            const ownerList = listById.get(item.listId);
            const listBadge =
              isAllView && ownerList
                ? { name: getListDisplayName(ownerList), color: ownerList.color }
                : undefined;
            const moveTargets =
              lists.length > 1 ? resolvedListsMeta.filter((l) => l.id !== item.listId) : undefined;

            return (
              <PrayerItem
                key={item.id}
                item={item}
                onChange={handleTextChange}
                onToggle={handleToggle}
                onDelete={handleDelete}
                isArchivedView={showArchived}
                isDragging={draggedItemId === item.id}
                listBadge={listBadge}
                moveTargets={moveTargets}
                onMove={handleMoveItem}
                onDragStart={(e) => handleDragStart(e, item.id)}
                onDragOver={(e) => handleDragOver(e, item.id)}
                onDrop={handleDrop}
                onDragEnd={() => {
                  setDraggedItemId(null);
                  setDropTargetListId(null);
                }}
              />
            );
          })}
        </Box>
      )}

      <ListDialog
        key={listDialogState.key}
        open={listDialogState.open}
        mode={listDialogState.mode}
        initialName={listDialogState.initialName}
        initialColor={listDialogState.initialColor}
        onClose={() => setListDialogState((prev) => ({ ...prev, open: false }))}
        onSave={handleSaveList}
      />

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
