// Meet / in-person body of the advisor's Advising Info panel: a progress rail with the next action beside the
// meeting access, booking context and reason, so the panel uses its width instead of one tall column.

import { useState } from 'react';
import { ArrowSquareOut, CalendarBlank, Check, Clock, Copy, MapPin, VideoCamera } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { formatIsoDay, formatIsoTime, slotDurationMinutes } from '@/shared/lib/appointmentDate';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { AppointmentContextLinks } from '../../../appointment/components/action-modal/AppointmentContextLinks';
import { AppointmentSessionProgress } from '../../../learning/components/AppointmentSessionProgress';
import { NextAction, nextAction, primaryButtonClass } from './AdvisorNextAction';

const hiddenScrollbarClass = '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden';
const cardClass = 'rounded-lg border border-line bg-white p-3.5';
const labelClass = 'text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle';
const iconTileClass = 'flex size-8 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand ring-1 ring-inset '
  + 'ring-brand/20';

function isSafeHttpUrl(raw?: string | null): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function MeetingAccess({ shown }: { shown: AdvisorAppointment }) {
  const [copied, setCopied] = useState(false);
  const mode = shown.consultationMode?.toUpperCase();
  const meetUrl = isSafeHttpUrl(shown.meetingLink) ? shown.meetingLink : null;
  const minutes = slotDurationMinutes(shown.startTime, shown.endTime);

  const copy = async () => {
    if (!meetUrl) return;
    try {
      await navigator.clipboard.writeText(meetUrl);
      setCopied(true);
      toast.success('Google Meet link copied.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      console.error('Clipboard write failed', error);
      toast.error('Could not copy link.');
    }
  };

  let access: string;
  if (mode === 'OFFLINE') access = shown.location || 'Location not set yet.';
  else if (meetUrl) access = meetUrl;
  else access = shown.status === 'PENDING' ? 'A Meet link is created when you accept.' : 'No Google Meet link available.';

  return (
    <div className={cn(cardClass, 'space-y-3')}>
      <div
        className={cn(
          'flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums text-ink-muted',
          '[&_svg]:size-3.5 [&_svg]:text-ink-subtle',
        )}
      >
        <span className="inline-flex items-center gap-1"><CalendarBlank aria-hidden />{formatIsoDay(shown.startTime)}</span>
        <span className="inline-flex items-center gap-1 font-semibold text-ink-primary">
          <Clock aria-hidden />
          {formatIsoTime(shown.startTime)} – {formatIsoTime(shown.endTime)}
          {minutes ? <span className="font-normal text-ink-subtle">({minutes}m)</span> : null}
        </span>
      </div>
      <div className="flex min-w-0 items-center gap-2.5">
        <span className={iconTileClass}>
          {mode === 'OFFLINE' ? <MapPin className="size-4" aria-hidden /> : <VideoCamera className="size-4" aria-hidden />}
        </span>
        <div className="min-w-0 flex-1">
          <p className={labelClass}>{mode === 'OFFLINE' ? 'Meeting location' : 'Google Meet'}</p>
          <p className={cn('truncate text-xs font-semibold', meetUrl ? 'text-brand' : 'text-ink-primary')}>{access}</p>
        </div>
        {meetUrl && (
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => void copy()}
              aria-label={copied ? 'Copied' : 'Copy link'}
              title="Copy link"
              className={cn(
                'inline-flex size-8 items-center justify-center rounded-md border border-line bg-white',
                'text-ink-secondary hover:bg-surface-hover',
              )}
            >
              {copied ? <Check className="size-3.5 text-emerald-600" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
            </button>
            <a
              href={meetUrl}
              target="_blank"
              rel="noreferrer"
              className={primaryButtonClass}
            >
              Join <ArrowSquareOut className="size-3.5" aria-hidden />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

export function AdvisorSessionInfoBody({
  shown,
  onOpenModal,
  onOpenReport,
}: {
  shown: AdvisorAppointment;
  onOpenModal: () => void;
  onOpenReport: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-surface-page lg:flex-row lg:overflow-hidden">
      <aside
        className={cn(
          'shrink-0 space-y-3 border-b border-line-soft p-4 lg:w-[260px] lg:overflow-y-auto lg:border-b-0 lg:border-r',
          hiddenScrollbarClass,
        )}
      >
        <AppointmentSessionProgress item={shown} nowMs={Date.now()} />
        <NextAction action={nextAction(shown, onOpenModal, onOpenReport)} />
      </aside>
      <div className={cn('min-w-0 flex-1 space-y-3 p-4 lg:overflow-y-auto', hiddenScrollbarClass)}>
        <MeetingAccess shown={shown} />
        <AppointmentContextLinks appointment={shown} />
        <div className={cardClass}>
          <p className={labelClass}>Booking reason</p>
          <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-ink-primary [overflow-wrap:anywhere]">
            {shown.reason || 'No reason provided.'}
          </p>
          {shown.decisionNote ? (
            <p className="mt-2.5 rounded-md bg-brand-soft/60 px-3 py-2 text-xs text-brand-ink">{shown.decisionNote}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
