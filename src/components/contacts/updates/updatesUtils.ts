import type { ContactUpdate } from '@/types/contacts';
import { dayKey, parseDayKey } from '../history/historyUtils';

// Updates with no author (written before authorship was recorded) share a lane.
export const NO_AUTHOR = 'none';

export interface UpdatesLane {
  authorId: string;
  name: string | null;
  avatarUrl?: string | null;
  updates: ContactUpdate[];
  contactsCount: number;
}

export function shiftDay(key: string, delta: number): string {
  const date = parseDayKey(key);
  date.setDate(date.getDate() + delta);
  return dayKey(date);
}

export function isDayKey(value: string | null): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parseDayKey(value).getTime());
}

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

// Matches the contact name, the entry text or the author.
export function matchesQuery(update: ContactUpdate, query: string): boolean {
  const q = normalize(query.trim());
  if (!q) return true;
  return [update.contact.name, update.content, update.user?.name ?? '']
    .some(text => normalize(text).includes(q));
}

// One lane per author, busiest first, newest update first inside each lane.
export function buildLanes(updates: ContactUpdate[]): UpdatesLane[] {
  const lanes = new Map<string, UpdatesLane>();
  for (const update of updates) {
    const authorId = update.user?.id ?? NO_AUTHOR;
    let lane = lanes.get(authorId);
    if (!lane) {
      lane = {
        authorId,
        name: update.user?.name ?? null,
        avatarUrl: update.user?.avatar_url,
        updates: [],
        contactsCount: 0,
      };
      lanes.set(authorId, lane);
    }
    lane.updates.push(update);
  }
  const result = [...lanes.values()];
  for (const lane of result) {
    lane.updates.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    lane.contactsCount = new Set(lane.updates.map(u => u.contact.id)).size;
  }
  return result.sort(
    (a, b) =>
      Number(a.authorId === NO_AUTHOR) - Number(b.authorId === NO_AUTHOR) ||
      b.updates.length - a.updates.length ||
      (a.name ?? '').localeCompare(b.name ?? ''),
  );
}
