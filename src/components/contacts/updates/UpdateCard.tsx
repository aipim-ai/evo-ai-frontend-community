import { Link } from 'react-router-dom';
import { CalendarClock } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import ContactAvatar from '@/components/chat/contact/ContactAvatar';
import type { ContactUpdate } from '@/types/contacts';
import { KIND_ICONS, dayKey, formatDayShort, formatTime } from '../history/historyUtils';

// Touches with the contact get the primary tint; internal notes stay neutral.
const KIND_TONE: Record<ContactUpdate['kind'], string> = {
  call: 'bg-primary/15 text-primary',
  message: 'bg-primary/15 text-primary',
  meeting: 'bg-primary/15 text-primary',
  email: 'bg-primary/15 text-primary',
  note: 'bg-muted text-muted-foreground',
};

interface UpdateCardProps {
  update: ContactUpdate;
}

// One history entry in the carousel: what kind, when it was logged, the
// contact (a link to its History tab) and the text.
export default function UpdateCard({ update }: UpdateCardProps) {
  const { t, currentLanguage } = useLanguage('contacts');
  const Icon = KIND_ICONS[update.kind] ?? KIND_ICONS.note;
  const created = new Date(update.created_at);
  const occurred = new Date(update.occurred_at);
  // An entry logged today about an earlier day says which day it was about.
  const aboutOtherDay = dayKey(occurred) !== dayKey(created);

  return (
    <article
      className="flex h-full w-72 shrink-0 snap-start flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm sm:w-80"
      data-testid="contact-update-card"
    >
      <header className="flex items-center gap-2 text-xs text-muted-foreground">
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full ${KIND_TONE[update.kind] ?? KIND_TONE.note}`}
          aria-hidden="true"
        >
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="font-medium text-foreground">{t(`history.types.${update.kind}`)}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={update.created_at}>{formatTime(created, currentLanguage)}</time>
        {aboutOtherDay && (
          <span
            className="ml-auto flex items-center gap-1 rounded-full bg-muted px-2 py-0.5"
            title={t('updates.card.occurredOn', { day: formatDayShort(dayKey(occurred), currentLanguage) })}
          >
            <CalendarClock className="h-3 w-3" aria-hidden="true" />
            {formatDayShort(dayKey(occurred), currentLanguage)}
          </span>
        )}
      </header>

      <Link
        to={`/contacts/${update.contact.id}?tab=history`}
        className="flex min-w-0 items-center gap-2 rounded-md hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ContactAvatar
          contact={{ id: update.contact.id, name: update.contact.name, thumbnail: update.contact.thumbnail }}
          size="sm"
          showColoredFallback
        />
        <span className="truncate text-sm font-semibold">{update.contact.name}</span>
      </Link>

      <p
        className="line-clamp-6 whitespace-pre-wrap break-words text-sm leading-relaxed"
        title={update.content}
      >
        {update.content}
      </p>
    </article>
  );
}
