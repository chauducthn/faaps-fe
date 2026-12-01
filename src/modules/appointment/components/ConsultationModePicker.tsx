import { ChatCircle, MapPin, VideoCamera } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';

export type ConsultationMode = 'CHAT' | 'MEET' | 'OFFLINE';

const options: { id: ConsultationMode; title: string; subtitle: string; Icon: typeof ChatCircle }[] = [
  { id: 'CHAT', title: 'Chat', subtitle: 'Text-based', Icon: ChatCircle },
  { id: 'MEET', title: 'Google Meet', subtitle: 'Video call', Icon: VideoCamera },
  { id: 'OFFLINE', title: 'In person', subtitle: 'On campus', Icon: MapPin },
];

export function ConsultationModePicker({
  value,
  onChange,
  location,
  onLocationChange,
}: {
  value: ConsultationMode;
  onChange: (value: ConsultationMode) => void;
  location: string;
  onLocationChange: (value: string) => void;
}) {
  return (
    <div role="group" aria-labelledby="meeting-format-label" className="flex min-w-0 shrink-0 flex-col gap-2">
      <p id="meeting-format-label" className="text-xs font-semibold text-ink-primary">
        Meeting format
      </p>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {options.map(({ id, title, subtitle, Icon }) => {
          const active = value === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(id)}
              className={cn(
                'flex h-full w-full min-w-0 items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-left',
                'transition-colors motion-reduce:transition-none',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                active
                  ? 'border-brand bg-brand-soft'
                  : 'border-line bg-surface-page hover:bg-surface-hover',
              )}
            >
              <Icon className={cn('size-4 shrink-0', active ? 'text-brand' : 'text-ink-muted')} aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold leading-tight text-ink-primary">{title}</span>
                <span className="mt-0.5 block truncate text-[11px] leading-tight text-ink-muted">{subtitle}</span>
              </span>
            </button>
          );
        })}
      </div>

      {value === 'OFFLINE' && (
        <label className="mt-0.5 flex flex-col gap-1.5">
          <span className="flex items-baseline gap-1 text-xs font-semibold text-ink-primary">
            Preferred location
            <span className="text-red-600">*</span>
          </span>
          <input
            value={location}
            onChange={(event) => onLocationChange(event.target.value)}
            maxLength={255}
            required
            placeholder="Building, room, or campus location"
            className={cn(
              'h-9 rounded-lg border border-line bg-surface-page px-3.5 text-sm text-ink-primary placeholder:text-ink-subtle',
              'focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15',
            )}
          />
        </label>
      )}
    </div>
  );
}
