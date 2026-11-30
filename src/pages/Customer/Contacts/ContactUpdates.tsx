import { useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@evoapi/design-system';
import { AlertCircle, ChevronLeft, ChevronRight, Lock, Newspaper, RefreshCw } from 'lucide-react';
import { BaseHeader } from '@/components/base';
import EmptyState from '@/components/base/EmptyState';
import ContactAvatar from '@/components/chat/contact/ContactAvatar';
import UpdatesCarousel from '@/components/contacts/updates/UpdatesCarousel';
import {
  buildLanes,
  isDayKey,
  matchesQuery,
  shiftDay,
} from '@/components/contacts/updates/updatesUtils';
import { dayKey, daysAgo, formatDayLong } from '@/components/contacts/history/historyUtils';
import { useAuth } from '@/contexts/AuthContext';
import { canSeeContactUpdates } from '@/constants/roles';
import { useContactUpdates } from '@/hooks/contacts/useContactUpdates';
import { useLanguage } from '@/hooks/useLanguage';

// Contacts > Updates: what every agent wrote in the contacts' history on a day,
// one carousel per agent. Account owners only (GET /contacts/updates).
export default function ContactUpdates() {
  const { user } = useAuth();
  if (!canSeeContactUpdates(user?.role?.key)) return <UpdatesForbidden />;
  return <UpdatesBoard />;
}

function UpdatesForbidden() {
  const { t } = useLanguage('contacts');
  return (
    <div className="h-full p-6">
      <EmptyState
        icon={Lock}
        title={t('updates.forbidden.title')}
        description={t('updates.forbidden.description')}
        className="h-full"
      />
    </div>
  );
}

function UpdatesBoard() {
  const { t, currentLanguage } = useLanguage('contacts');
  const [searchParams, setSearchParams] = useSearchParams();
  const today = dayKey(new Date());
  const requested = searchParams.get('date');
  const date = isDayKey(requested) && requested <= today ? requested : today;
  const isToday = date === today;
  const { day, loading, error, reload } = useContactUpdates(date, isToday);
  const [query, setQuery] = useState('');
  const [author, setAuthor] = useState<string | null>(null);

  const goTo = (next: string) => {
    const params = new URLSearchParams(searchParams);
    if (next === today) params.delete('date');
    else params.set('date', next);
    setSearchParams(params, { replace: true });
    setAuthor(null);
  };

  const matching = useMemo(
    () => (day?.updates ?? []).filter(update => matchesQuery(update, query)),
    [day, query],
  );
  const lanes = useMemo(() => buildLanes(matching), [matching]);
  const visibleLanes = author ? lanes.filter(lane => lane.authorId === author) : lanes;

  const dayTitle =
    date === today
      ? t('history.feed.today')
      : date === shiftDay(today, -1)
        ? t('history.feed.yesterday')
        : formatDayLong(date, currentLanguage);

  const authorName = (name: string | null) => name ?? t('updates.lanes.noAuthor');

  return (
    <div className="flex h-full flex-col overflow-auto p-6" data-testid="contact-updates-page">
      <BaseHeader
        title={t('updates.title')}
        subtitle={t('updates.subtitle')}
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder={t('updates.search')}
        secondaryActions={[
          {
            label: t('updates.refresh'),
            icon: <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />,
            onClick: () => void reload(),
            variant: 'outline',
            disabled: loading,
          },
        ]}
      />

      {/* Day navigation */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-lg border border-border">
          <Button
            variant="ghost"
            size="sm"
            className="rounded-r-none"
            onClick={() => goTo(shiftDay(date, -1))}
            aria-label={t('updates.day.previous')}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-[11rem] px-2 text-center" aria-live="polite">
            <div className="text-sm font-semibold capitalize">{dayTitle}</div>
            {daysAgo(date) <= 1 && (
              <div className="text-xs capitalize text-muted-foreground">
                {formatDayLong(date, currentLanguage)}
              </div>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="rounded-l-none"
            onClick={() => goTo(shiftDay(date, 1))}
            disabled={isToday}
            aria-label={t('updates.day.next')}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <input
          type="date"
          value={date}
          max={today}
          onChange={event => isDayKey(event.target.value) && goTo(event.target.value)}
          aria-label={t('updates.day.pick')}
          className="h-9 rounded-lg border border-border bg-background px-2 text-sm [color-scheme:light_dark]"
        />
        {!isToday && (
          <Button variant="outline" size="sm" onClick={() => goTo(today)}>
            {t('updates.day.today')}
          </Button>
        )}
        {isToday && (
          <span className="text-xs text-muted-foreground">{t('updates.day.live')}</span>
        )}
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="flex-1">{t('updates.loadError')}</p>
          <Button size="sm" variant="outline" onClick={() => void reload()}>
            {t('history.actions.retry')}
          </Button>
        </div>
      ) : !day ? (
        <div role="status" className="py-16 text-center text-sm text-muted-foreground">
          {t('updates.loading')}
        </div>
      ) : day.total === 0 ? (
        <EmptyState
          icon={Newspaper}
          title={t('updates.empty.title')}
          description={t(isToday ? 'updates.empty.today' : 'updates.empty.day')}
          className="mt-6 flex-1"
        />
      ) : (
        <>
          {/* Totals and the per-agent filter */}
          <div className="mt-5 grid grid-cols-3 gap-3 sm:max-w-xl">
            <Stat label={t('updates.stats.updates')} value={day.total} />
            <Stat label={t('updates.stats.contacts')} value={day.contactsCount} />
            <Stat label={t('updates.stats.agents')} value={day.authors.filter(a => a.id).length} />
          </div>

          <div
            className="mt-4 flex gap-2 overflow-x-auto pb-1"
            role="toolbar"
            aria-label={t('updates.filter.label')}
          >
            <Chip active={author === null} onClick={() => setAuthor(null)}>
              {t('updates.filter.all')}
              <Count>{matching.length}</Count>
            </Chip>
            {lanes.map(lane => (
              <Chip
                key={lane.authorId}
                active={author === lane.authorId}
                onClick={() => setAuthor(author === lane.authorId ? null : lane.authorId)}
              >
                <ContactAvatar
                  contact={{ id: lane.authorId, name: authorName(lane.name), avatar_url: lane.avatarUrl }}
                  size="sm"
                  showColoredFallback
                  className="!h-5 !w-5 text-[10px]"
                />
                {authorName(lane.name)}
                <Count>{lane.updates.length}</Count>
              </Chip>
            ))}
          </div>

          {day.truncated && (
            <p className="mt-3 text-xs text-muted-foreground">
              {t('updates.truncated', { shown: day.updates.length, total: day.total })}
            </p>
          )}

          {visibleLanes.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">{t('updates.noMatch')}</p>
          ) : (
            <div className="mt-6 flex flex-col gap-8">
              {visibleLanes.map(lane => (
                <section key={lane.authorId} aria-labelledby={`lane-${lane.authorId}`}>
                  <header className="mb-3 flex items-center gap-3">
                    <ContactAvatar
                      contact={{ id: lane.authorId, name: authorName(lane.name), avatar_url: lane.avatarUrl }}
                      size="md"
                      showColoredFallback
                    />
                    <div className="min-w-0">
                      <h2 id={`lane-${lane.authorId}`} className="truncate text-base font-semibold">
                        {authorName(lane.name)}
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        {t('updates.lanes.summary', {
                          count: lane.updates.length,
                          contacts: lane.contactsCount,
                        })}
                      </p>
                    </div>
                  </header>
                  <UpdatesCarousel
                    label={t('updates.lanes.carousel', { name: authorName(lane.name) })}
                    updates={lane.updates}
                  />
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border px-4 py-3">
      <div className="text-2xl font-semibold tabular-nums">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors ${
        active
          ? 'border-primary bg-primary/15 text-primary'
          : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground'
      }`}
    >
      {children}
    </button>
  );
}

function Count({ children }: { children: ReactNode }) {
  return <span className="text-xs tabular-nums opacity-70">{children}</span>;
}
