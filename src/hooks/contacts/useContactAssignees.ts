import { useCallback, useEffect, useState } from 'react';
import { contactUpdatesService } from '@/services/contacts';
import type { ContactAssignees } from '@/types/contacts';

export interface UseContactAssigneesReturn {
  data: ContactAssignees | null;
  loading: boolean;
  // Until the answer arrives the viewer is treated as able to write, so the
  // composer does not flicker; the API refuses a write it does not allow.
  canWrite: boolean;
  canManage: boolean;
  save: (userIds: string[]) => Promise<void>;
}

// The agents a contact is assigned to, and whether the viewer may write its
// history and costs (GET/PUT /contacts/:id/assignees).
export function useContactAssignees(contactId: string | undefined): UseContactAssigneesReturn {
  const [data, setData] = useState<ContactAssignees | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setData(null);
    if (!contactId) return;
    let cancelled = false;
    setLoading(true);
    contactUpdatesService
      .getAssignees(contactId)
      .then(result => {
        if (!cancelled) setData(result);
      })
      .catch(err => {
        if (!cancelled) console.error('Error loading contact assignees:', err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [contactId]);

  const save = useCallback(
    async (userIds: string[]) => {
      if (!contactId) return;
      setData(await contactUpdatesService.setAssignees(contactId, userIds));
    },
    [contactId],
  );

  return {
    data,
    loading,
    canWrite: data?.can_write ?? true,
    canManage: data?.can_manage ?? false,
    save,
  };
}
