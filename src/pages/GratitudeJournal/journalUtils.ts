import { format } from 'date-fns';
import { htmlToPlainText, isContentEmpty } from '@/utils/textUtils';
import type { PrayerItem } from '@/pages/PrayerList/types';

export const ENTRY_STORAGE_PREFIX = 'gratia_entries_';
const PRAYER_STORAGE_KEY = 'gratia_prayer_items';

export interface JournalEntrySummary {
  dateStr: string;
  date: Date;
  html: string;
  plainText: string;
}

export const getStorageKey = (date: Date): string =>
  `${ENTRY_STORAGE_PREFIX}${format(date, 'yyyy-MM-dd')}`;

export function parseLocalDateStr(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

export function getInitialHighlightedDays(): Set<string> {
  const days = new Set<string>();
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (key?.startsWith(ENTRY_STORAGE_PREFIX)) {
      const dateStr = key.replace(ENTRY_STORAGE_PREFIX, '');
      const storedContent = localStorage.getItem(key);
      if (!isContentEmpty(storedContent)) {
        days.add(dateStr);
      }
    }
  }
  return days;
}

export function loadAllJournalEntries(): JournalEntrySummary[] {
  const entries: JournalEntrySummary[] = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (!key?.startsWith(ENTRY_STORAGE_PREFIX)) continue;

    const dateStr = key.replace(ENTRY_STORAGE_PREFIX, '');
    const date = parseLocalDateStr(dateStr);
    if (!date) continue;

    const html = localStorage.getItem(key) || '';
    const plainText = htmlToPlainText(html);
    if (!plainText) continue;

    entries.push({ dateStr, date, html, plainText });
  }

  entries.sort((a, b) => b.dateStr.localeCompare(a.dateStr));
  return entries;
}

export function getArchivedPrayersForDate(dateStr: string): PrayerItem[] {
  const stored = localStorage.getItem(PRAYER_STORAGE_KEY);
  if (!stored) return [];
  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item: PrayerItem) =>
        item.isArchived &&
        typeof item.archivedAt === 'number' &&
        !Number.isNaN(item.archivedAt) &&
        format(item.archivedAt, 'yyyy-MM-dd') === dateStr
    );
  } catch {
    return [];
  }
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
