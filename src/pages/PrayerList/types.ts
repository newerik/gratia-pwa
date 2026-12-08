export const DEFAULT_LIST_ID = 'default';
export const ALL_LISTS_ID = 'all';

export interface PrayerListGroup {
  id: string;
  name: string;
  color?: string;
  order: number;
  createdAt: number;
}

export interface PrayerItem {
  id: string;
  text: string;
  isArchived: boolean;
  archivedAt?: number;
  order: number;
  createdAt: number;
  listId: string;
}
