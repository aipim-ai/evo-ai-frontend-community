import type { HistoryKind } from './history';

// GET /contacts/updates — one history entry written on the day, with the
// contact it is about and the user who wrote it. Account owners only.
export interface ContactUpdate {
  id: string;
  content: string;
  kind: HistoryKind;
  occurred_at: string;
  created_at: string;
  updated_at: string;
  contact: {
    id: string;
    name: string;
    type?: 'person' | 'company';
    thumbnail?: string | null;
  };
  user: { id: string; name: string; avatar_url?: string | null } | null;
}

export interface ContactUpdatesAuthor {
  id: string | null;
  name: string | null;
  avatar_url?: string | null;
  count: number;
}

export interface ContactUpdatesDay {
  updates: ContactUpdate[];
  date: string;
  total: number;
  truncated: boolean;
  contactsCount: number;
  authors: ContactUpdatesAuthor[];
}

// GET/PUT /contacts/:id/assignees — the agents responsible for a contact.
// While the list is not empty, only they (and admins) can write the history.
export interface ContactAssignee {
  id: string;
  name: string;
  email?: string;
  avatar_url?: string | null;
  assigned_at?: string;
}

export interface ContactAssignees {
  assignees: ContactAssignee[];
  can_write: boolean;
  can_manage: boolean;
}
