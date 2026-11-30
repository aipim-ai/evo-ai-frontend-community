import api from '@/services/core/api';
import { extractData } from '@/utils/apiHelpers';
import type {
  ContactAssignees,
  ContactUpdate,
  ContactUpdatesAuthor,
  ContactUpdatesDay,
} from '@/types/contacts';

interface UpdatesMeta {
  date: string;
  total: number;
  truncated: boolean;
  contacts_count: number;
  users: ContactUpdatesAuthor[];
}

// The team's contact updates of a day (account owners) and the agents each
// contact is assigned to.
class ContactUpdatesService {
  async listDay(
    date: string,
    options?: { timezone?: string; signal?: AbortSignal },
  ): Promise<ContactUpdatesDay> {
    const response = await api.get('/contacts/updates', {
      params: { date, timezone: options?.timezone },
      signal: options?.signal,
    });
    const meta = (response.data?.meta ?? {}) as Partial<UpdatesMeta>;
    return {
      updates: extractData<ContactUpdate[]>(response) ?? [],
      date: meta.date ?? date,
      total: meta.total ?? 0,
      truncated: !!meta.truncated,
      contactsCount: meta.contacts_count ?? 0,
      authors: meta.users ?? [],
    };
  }

  async getAssignees(contactId: string): Promise<ContactAssignees> {
    const response = await api.get(`/contacts/${contactId}/assignees`);
    return extractData<ContactAssignees>(response);
  }

  // An empty list opens the contact to every agent again.
  async setAssignees(contactId: string, userIds: string[]): Promise<ContactAssignees> {
    const response = await api.put(`/contacts/${contactId}/assignees`, { user_ids: userIds });
    return extractData<ContactAssignees>(response);
  }
}

export const contactUpdatesService = new ContactUpdatesService();
