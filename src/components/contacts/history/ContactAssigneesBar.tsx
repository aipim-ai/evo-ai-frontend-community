import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@evoapi/design-system';
import { Check, Loader2, Lock, UserPlus, Users } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import ContactAvatar from '@/components/chat/contact/ContactAvatar';
import { usersService } from '@/services/users';
import type { User } from '@/types/users';
import type { UseContactAssigneesReturn } from '@/hooks/contacts/useContactAssignees';

interface ContactAssigneesBarProps {
  assignees: UseContactAssigneesReturn;
}

// Who is responsible for the contact. While the list has anyone, only they
// (and admins) write the history; admins pick the agents here.
export default function ContactAssigneesBar({ assignees }: ContactAssigneesBarProps) {
  const { t } = useLanguage('contacts');
  const [open, setOpen] = useState(false);
  const [users, setUsers] = useState<User[] | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const list = assignees.data?.assignees ?? [];
  const selected = new Set(list.map(a => a.id));

  useEffect(() => {
    if (!open || users) return;
    usersService
      .getUsers({ page: 1, per_page: 100, sort: 'name', order: 'asc' })
      .then(response => setUsers(response.data ?? []))
      .catch(err => {
        console.error('Error loading users:', err);
        setUsers([]);
      });
  }, [open, users]);

  const toggle = async (userId: string) => {
    const next = selected.has(userId)
      ? list.map(a => a.id).filter(id => id !== userId)
      : [...list.map(a => a.id), userId];
    setSavingId(userId);
    try {
      await assignees.save(next);
    } catch (err) {
      console.error('Error saving contact assignees:', err);
      toast.error(t('assignees.error'));
    } finally {
      setSavingId(null);
    }
  };

  if (assignees.loading && !assignees.data) return null;

  return (
    <section
      aria-label={t('assignees.title')}
      className="flex flex-wrap items-center gap-2 rounded-xl border border-border px-3 py-2"
      data-testid="contact-assignees"
    >
      <Users className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="text-sm font-medium">{t('assignees.title')}</span>

      {list.length === 0 ? (
        <span className="text-sm text-muted-foreground">{t('assignees.none')}</span>
      ) : (
        <ul className="flex flex-wrap items-center gap-1.5">
          {list.map(person => (
            <li
              key={person.id}
              className="flex items-center gap-1.5 rounded-full bg-muted py-0.5 pl-0.5 pr-2.5 text-xs"
            >
              <ContactAvatar
                contact={{ id: person.id, name: person.name, avatar_url: person.avatar_url }}
                size="sm"
                showColoredFallback
                className="!h-5 !w-5 text-[10px]"
              />
              {person.name}
            </li>
          ))}
        </ul>
      )}

      <span className="flex-1" />

      {!assignees.canWrite && (
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <Lock className="h-3 w-3" aria-hidden="true" />
          {t('assignees.readOnly')}
        </span>
      )}

      {assignees.canManage && (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-7">
              <UserPlus className="mr-1 h-3.5 w-3.5" />
              {t('assignees.manage')}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-0" align="end">
            <Command>
              <CommandInput placeholder={t('assignees.search')} />
              <CommandList>
                {users === null ? (
                  <div className="flex items-center justify-center gap-2 py-3 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {t('assignees.loading')}
                  </div>
                ) : (
                  <>
                    <CommandEmpty>{t('assignees.empty')}</CommandEmpty>
                    <CommandGroup>
                      {users.map(user => (
                        <CommandItem
                          key={user.id}
                          value={`${user.name} ${user.email}`}
                          onSelect={() => void toggle(user.id)}
                          disabled={savingId !== null}
                        >
                          {savingId === user.id ? (
                            <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check
                              className={`mr-2 h-3.5 w-3.5 ${selected.has(user.id) ? 'opacity-100' : 'opacity-0'}`}
                            />
                          )}
                          <span className="min-w-0 flex-1 truncate">{user.name}</span>
                          <span className="ml-2 truncate text-xs text-muted-foreground">
                            {user.role?.name}
                          </span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </>
                )}
              </CommandList>
            </Command>
            <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
              {t('assignees.hint')}
            </p>
          </PopoverContent>
        </Popover>
      )}
    </section>
  );
}
