import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ContactUpdate, ContactUpdatesDay } from '@/types/contacts';

const listDay = vi.fn();
let roleKey = 'account_owner';

vi.mock('@/services/contacts', () => ({
  contactUpdatesService: { listDay: (...args: unknown[]) => listDay(...args) },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'me', role: { key: roleKey } } }),
}));

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      opts && 'name' in opts ? `${key}|${opts.name}` : key,
    currentLanguage: 'en',
  }),
}));

// BaseHeader pulls in the whole design system; a stub with the search box is enough.
vi.mock('@/components/base', () => ({
  BaseHeader: ({ title, onSearchChange }: { title: string; onSearchChange: (v: string) => void }) => (
    <div>
      <h1>{title}</h1>
      <input aria-label="search" onChange={e => onSearchChange(e.target.value)} />
    </div>
  ),
}));

import ContactUpdates from '@/pages/Customer/Contacts/ContactUpdates';

const update = (id: string, user: ContactUpdate['user'], contact: string, hour: number): ContactUpdate => {
  const at = new Date();
  at.setHours(hour, 0, 0, 0);
  return {
    id,
    content: `texto ${id}`,
    kind: 'call',
    occurred_at: at.toISOString(),
    created_at: at.toISOString(),
    updated_at: at.toISOString(),
    contact: { id: `c-${contact}`, name: contact },
    user,
  };
};

const ana = { id: 'u-ana', name: 'Ana' };
const beto = { id: 'u-beto', name: 'Beto' };

const day = (updates: ContactUpdate[]): ContactUpdatesDay => ({
  updates,
  date: '2026-11-30',
  total: updates.length,
  truncated: false,
  contactsCount: new Set(updates.map(u => u.contact.id)).size,
  authors: [
    { id: 'u-ana', name: 'Ana', count: 2 },
    { id: 'u-beto', name: 'Beto', count: 1 },
  ],
});

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/contacts/updates']}>
      <ContactUpdates />
    </MemoryRouter>,
  );

describe('ContactUpdates', () => {
  beforeEach(() => {
    roleKey = 'account_owner';
    listDay.mockReset();
  });

  it("shows one carousel per agent with the day's updates", async () => {
    listDay.mockResolvedValue(
      day([update('1', ana, 'Aurora', 9), update('2', beto, 'Mercado Sol', 10), update('3', ana, 'Lumen', 11)]),
    );
    renderPage();

    const anaLane = await screen.findByRole('region', { name: 'updates.lanes.carousel|Ana' });
    expect(within(anaLane).getAllByTestId('contact-update-card')).toHaveLength(2);
    expect(within(anaLane).getByText('Lumen').closest('a')).toHaveAttribute('href', '/contacts/c-Lumen?tab=history');
    expect(screen.getByRole('region', { name: 'updates.lanes.carousel|Beto' })).toBeInTheDocument();
    expect(listDay).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), expect.anything());
  });

  it('filters by agent and by search', async () => {
    const user = userEvent.setup();
    listDay.mockResolvedValue(day([update('1', ana, 'Aurora', 9), update('2', beto, 'Mercado Sol', 10)]));
    renderPage();

    await screen.findByRole('region', { name: 'updates.lanes.carousel|Ana' });
    await user.click(screen.getByRole('button', { name: /Beto/ }));
    expect(screen.queryByRole('region', { name: 'updates.lanes.carousel|Ana' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /updates.filter.all/ }));
    await user.type(screen.getByLabelText('search'), 'aurora');
    expect(screen.queryByRole('region', { name: 'updates.lanes.carousel|Beto' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'updates.lanes.carousel|Ana' })).toBeInTheDocument();
  });

  it('goes back a day and offers to return to today', async () => {
    const user = userEvent.setup();
    listDay.mockResolvedValue(day([]));
    renderPage();

    await screen.findByText('updates.empty.title');
    await user.click(screen.getByLabelText('updates.day.previous'));
    await waitFor(() => expect(listDay).toHaveBeenCalledTimes(2));
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const key = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    expect(listDay.mock.calls[1][0]).toBe(key);
    expect(screen.getByRole('button', { name: 'updates.day.today' })).toBeInTheDocument();
  });

  it('is closed to anyone who is not an account owner', () => {
    roleKey = 'agent';
    renderPage();

    expect(screen.getByText('updates.forbidden.title')).toBeInTheDocument();
    expect(listDay).not.toHaveBeenCalled();
  });
});
