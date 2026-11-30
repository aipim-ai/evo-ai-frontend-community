import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import type { ContactUpdate } from '@/types/contacts';
import UpdateCard from './UpdateCard';

interface UpdatesCarouselProps {
  label: string;
  updates: ContactUpdate[];
}

// A horizontal, snap-scrolling row of update cards with previous/next buttons;
// the arrow keys move it too when it has focus.
export default function UpdatesCarousel({ label, updates }: UpdatesCarouselProps) {
  const { t } = useLanguage('contacts');
  const trackRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setEdges({
      start: track.scrollLeft <= 1,
      end: track.scrollLeft + track.clientWidth >= track.scrollWidth - 1,
    });
  }, []);

  useEffect(() => {
    measure();
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [measure, updates.length]);

  const page = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth * 0.85, behavior: 'smooth' });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      page(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      page(-1);
    }
  };

  const arrow =
    'absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/95 text-foreground shadow-md transition-opacity hover:bg-muted disabled:pointer-events-none disabled:opacity-0';

  return (
    <div className="group/carousel relative">
      <button
        type="button"
        className={`${arrow} -left-3`}
        onClick={() => page(-1)}
        disabled={edges.start}
        aria-label={t('updates.carousel.previous')}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <div
        ref={trackRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={label}
        tabIndex={0}
        onScroll={measure}
        onKeyDown={onKeyDown}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [scrollbar-width:thin]"
      >
        {updates.map((update, index) => (
          <div
            key={update.id}
            role="group"
            aria-roledescription="slide"
            aria-label={t('updates.carousel.position', { index: index + 1, total: updates.length })}
          >
            <UpdateCard update={update} />
          </div>
        ))}
      </div>
      <button
        type="button"
        className={`${arrow} -right-3`}
        onClick={() => page(1)}
        disabled={edges.end}
        aria-label={t('updates.carousel.next')}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
      {/* Fades hint that there is more to the side. */}
      {!edges.end && (
        <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-background to-transparent" />
      )}
      {!edges.start && (
        <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-background to-transparent" />
      )}
    </div>
  );
}
