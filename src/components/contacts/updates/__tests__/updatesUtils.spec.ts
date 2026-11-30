import { describe, expect, it } from 'vitest';
import type { ContactUpdate } from '@/types/contacts';
import { NO_AUTHOR, buildLanes, isDayKey, matchesQuery, shiftDay } from '../updatesUtils';

const update = (
  id: string,
  created: string,
  user: ContactUpdate['user'],
  contactId = 'c1',
  extra: Partial<ContactUpdate> = {},
): ContactUpdate => ({
  id,
  content: `texto ${id}`,
  kind: 'call',
  occurred_at: created,
  created_at: created,
  updated_at: created,
  contact: { id: contactId, name: `Contato ${contactId}` },
  user,
  ...extra,
});

const ana = { id: 'u-ana', name: 'Ana' };
const beto = { id: 'u-beto', name: 'Beto' };

describe('buildLanes', () => {
  it('makes one lane per author, busiest first, newest update first, no author last', () => {
    const lanes = buildLanes([
      update('1', '2026-11-27T09:00:00-03:00', ana, 'c1'),
      update('2', '2026-11-27T11:00:00-03:00', beto, 'c2'),
      update('3', '2026-11-27T15:00:00-03:00', ana, 'c1'),
      update('4', '2026-11-27T16:00:00-03:00', null, 'c3'),
      update('5', '2026-11-27T10:00:00-03:00', ana, 'c4'),
    ]);

    expect(lanes.map(l => l.authorId)).toEqual(['u-ana', 'u-beto', NO_AUTHOR]);
    expect(lanes[0].updates.map(u => u.id)).toEqual(['3', '5', '1']);
    expect(lanes[0].contactsCount).toBe(2);
    expect(lanes[2].name).toBeNull();
  });
});

describe('matchesQuery', () => {
  const u = update('1', '2026-11-27T09:00:00-03:00', ana, 'c1', {
    content: 'Ligação sobre a proposta',
    contact: { id: 'c1', name: 'Laboratório Aurora' },
  });

  it('matches contact, text or author, ignoring case and accents', () => {
    expect(matchesQuery(u, 'laboratorio')).toBe(true);
    expect(matchesQuery(u, 'LIGACAO')).toBe(true);
    expect(matchesQuery(u, 'ana')).toBe(true);
    expect(matchesQuery(u, '  ')).toBe(true);
    expect(matchesQuery(u, 'boleto')).toBe(false);
  });
});

describe('day keys', () => {
  it('shifts across months and validates keys', () => {
    expect(shiftDay('2026-12-01', -1)).toBe('2026-11-30');
    expect(shiftDay('2026-11-30', 1)).toBe('2026-12-01');
    expect(isDayKey('2026-11-27')).toBe(true);
    expect(isDayKey('27/11/2026')).toBe(false);
    expect(isDayKey(null)).toBe(false);
  });
});
