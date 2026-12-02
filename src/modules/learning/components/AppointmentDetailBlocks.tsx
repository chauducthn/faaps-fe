// Presentational blocks used inside AppointmentDetailsSidebar.

import type { ReactNode } from 'react';
import { ArrowSquareOut, ChatCircle, MapPin, VideoCamera, type Icon } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';

/** Maps a consultation mode to its display label and icon. */
export function getConsultationFormat(consultationMode?: string | null): { label: string; Icon: Icon } {
  const mode = consultationMode?.toUpperCase();
  if (mode === 'OFFLINE') return { label: 'In person', Icon: MapPin };
  if (mode === 'MEET') return { label: 'Google Meet', Icon: VideoCamera };
  if (mode === 'CHAT') return { label: 'Chat', Icon: ChatCircle };
  return { label: '—', Icon: ChatCircle };
}

export function DetailCell({
  icon,
  label,
  value,
  trailing,
  tone = 'neutral',
  className,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  trailing?: ReactNode;
  tone?: 'brand' | 'neutral';
  className?: string;
}) {
  return (
    <div className={cn('flex min-w-0 items-center gap-2 bg-surface-page px-2.5 py-2', className)}>
      <span
        className={cn(
          'flex size-6 shrink-0 items-center justify-center rounded-md ring-1 ring-inset [&_svg]:size-3.5',
          tone === 'brand'
            ? 'bg-brand-soft text-brand ring-brand/20'
            : 'bg-white text-ink-secondary ring-line',
        )}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">{label}</p>
        <p className="truncate text-xs font-semibold tabular-nums text-ink-primary">{value}</p>
      </div>
      {trailing}
    </div>
  );
}

export function DetailLine({
  icon,
  label,
  value,
  trailing,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  trailing?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2 bg-surface-page px-2.5 py-1.5">
      <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-ink-muted [&_svg]:size-3.5 [&_svg]:text-ink-subtle">
        {icon}
        {label}
      </span>
      <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold tabular-nums text-ink-primary">
        <span className="truncate">{value}</span>
        {trailing}
      </span>
    </div>
  );
}

export function MeetingAccessBlock({
  meetingLink,
  location,
}: {
  meetingLink?: string | null;
  location?: string | null;
}) {
  if (!meetingLink && !location) return null;
  return (
    <div className="space-y-2 rounded-lg border border-line bg-surface-page p-2.5">
      <div className="flex min-w-0 items-center gap-2">
        <span
          className={cn(
            'flex size-6 shrink-0 items-center justify-center rounded-md',
            'bg-brand-soft text-brand ring-1 ring-inset ring-brand/20',
          )}
        >
          {meetingLink ? (
            <VideoCamera className="size-3.5" aria-hidden />
          ) : (
            <MapPin className="size-3.5" aria-hidden />
          )}
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
            {meetingLink ? 'Online meeting link' : 'Meeting location'}
          </p>
          <p className="truncate text-xs font-medium text-ink-primary">{meetingLink ?? location}</p>
        </div>
      </div>
      {meetingLink && (
        <a
          href={meetingLink}
          target="_blank"
          rel="noreferrer"
          className={cn(
            'inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-brand px-3',
            'text-xs font-semibold text-white transition-colors hover:bg-brand-hover',
          )}
        >
          Join Meet <ArrowSquareOut className="size-3.5" aria-hidden />
        </a>
      )}
    </div>
  );
}
