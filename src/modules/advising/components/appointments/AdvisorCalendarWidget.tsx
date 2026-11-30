// Booking calendar of the advisor dashboard.
//
// The advisor used to open a dedicated Appointments page. The calendar now lives on the
// overview next to the request queue: the week strip on top, the shared WeeklyCalendar
// grid below, and the shared action modal to accept, reject or complete a session.
//
// The widget reuses the shared WeeklyCalendar and the shared week navigation, so the
// grid reads exactly like the rest of the product.

import { useMemo, useState } from 'react';
import { ArrowsClockwise as RefreshCw, CaretLeft as ChevronLeft, CaretRight as ChevronRight } from '@phosphor-icons/react';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { useAdvisorAppointments } from '../../../appointment/hooks/queries/useAppointmentQueries';
import { toDateKey, weekDays } from '../../../../shared/lib/appointmentDate';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { WeeklyCalendar, shiftWeek, weekLabel } from '../../../appointment/components/WeeklyCalendar';
import { AdvisorCalendarStats } from './AdvisorCalendarStats';

interface AdvisorCalendarWidgetProps {
  /** Opens the shared appointment action modal for the picked session. */
  onSelect: (appointment: AdvisorAppointment) => void;
  mode?: string;
  status?: string;
}

export function AdvisorCalendarWidget({ onSelect, mode = '', status = '' }: AdvisorCalendarWidgetProps) {
  const [weekAnchor, setWeekAnchor] = useState(() => new Date());

  const { from, to } = useMemo(() => {
    const days = weekDays(weekAnchor).map(toDateKey);
    return { from: days[0], to: days[6] };
  }, [weekAnchor]);

  const query = useAdvisorAppointments(from, to);
  const appointments = (query.data ?? []).filter((item) => (!mode || item.consultationMode === mode)
    && (!status || item.status === status));

  return (
    <section className="rounded-lg border border-line bg-white p-6 shadow-2xs sm:p-8">
      <AdvisorCalendarStats appointments={appointments} isLoading={query.isLoading} />

      <div className="mt-6 overflow-hidden rounded-lg border border-line">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line-soft bg-surface-page/50 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void query.refetch()}
              disabled={query.isFetching}
              aria-label="Refresh appointments"
              className={WEEK_BUTTON_CLASS}
            >
              <RefreshCw className={query.isFetching ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => setWeekAnchor((d) => shiftWeek(d, -1))}
              aria-label="Previous week"
              className={WEEK_BUTTON_CLASS}
            >
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            <span className="min-w-[170px] text-center text-[13px] font-semibold text-ink-primary">
              {weekLabel(weekAnchor)}
            </span>
            <button
              type="button"
              onClick={() => setWeekAnchor((d) => shiftWeek(d, 1))}
              aria-label="Next week"
              className={WEEK_BUTTON_CLASS}
            >
              <ChevronRight className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => setWeekAnchor(new Date())}
              className={TODAY_BUTTON_CLASS}
            >
              Today
            </button>
          </div>
        </div>

        <div className="p-4">
          {query.isError ? (
            <InlineAlert tone="error" role="alert">
              Could not load your appointments.{' '}
              <button type="button" onClick={() => void query.refetch()} className="font-semibold underline">
                Retry
              </button>
            </InlineAlert>
          ) : (
            <WeeklyCalendar
              weekAnchor={weekAnchor}
              appointments={appointments}
              isLoading={query.isLoading}
              onSelect={onSelect}
            />
          )}
        </div>
      </div>
    </section>
  );
}

/** Square icon button of the week navigation, matching the admin toolbar style. */
const WEEK_BUTTON_CLASS =
  'flex size-9 shrink-0 items-center justify-center rounded-md border border-line bg-white text-ink-secondary ' +
  'transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ' +
  'disabled:cursor-not-allowed disabled:opacity-60';

/** Outline action of the week navigation, matching the admin toolbar style. */
const TODAY_BUTTON_CLASS =
  'inline-flex h-9 shrink-0 items-center rounded-md border border-line bg-white px-3.5 text-[13px] font-medium ' +
  'text-ink-secondary transition-colors hover:bg-surface-hover';
