import { ChatCircle, MapPin, VideoCamera } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';

export type ConsultationMode = 'CHAT' | 'MEET' | 'OFFLINE';

const options: { id: ConsultationMode; title: string; description: string; Icon: typeof ChatCircle }[] = [
  { id: 'CHAT', title: 'Chat', description: 'Talk in the appointment chat', Icon: ChatCircle },
  { id: 'MEET', title: 'Google Meet', description: 'Meet online by video', Icon: VideoCamera },
  { id: 'OFFLINE', title: 'In person', description: 'Meet at a preferred location', Icon: MapPin },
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
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="text-xs font-semibold text-ink-secondary">How would you like to meet?</legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {options.map(({ id, title, description, Icon }) => {
          const active = value === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(id)}
              className={cn(
                'flex min-w-0 flex-col items-start gap-1 overflow-hidden rounded-md border p-2 text-left',
                'transition-colors motion-reduce:transition-none',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                active ? 'border-brand bg-brand-soft' : 'border-line bg-white hover:bg-surface-hover',
              )}
            >
              <span className="flex w-full min-w-0 items-center gap-1">
                <Icon className={cn('size-3.5 shrink-0', active ? 'text-brand' : 'text-ink-muted')} aria-hidden />
                <span className="truncate text-xs font-semibold text-ink-primary">{title}</span>
              </span>
              <span className="w-full break-words text-[11px] leading-4 text-ink-muted">{description}</span>
            </button>
          );
        })}
      </div>
      {value === 'OFFLINE' && (
        <label className="flex flex-col gap-1 text-xs font-medium text-ink-secondary">
          Preferred location
          <input
            value={location}
            onChange={(event) => onLocationChange(event.target.value)}
            maxLength={255}
            required
            placeholder="Building, room, or campus location"
            className={cn(
              'h-9 rounded-md border border-line bg-white px-3 text-sm text-ink-primary placeholder:text-ink-subtle',
              'focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15',
            )}
          />
        </label>
      )}
    </fieldset>
  );
}
