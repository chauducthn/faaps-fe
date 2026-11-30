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
    <fieldset className="flex flex-col gap-2">
      <legend className="text-xs font-semibold text-ink-secondary">How would you like to meet?</legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {options.map(({ id, title, description, Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={value === id}
            onClick={() => onChange(id)}
            className={cn(
              'flex min-h-16 items-start gap-2 rounded-md border p-2 text-left transition-colors motion-reduce:transition-none',
              value === id ? 'border-brand bg-brand-soft' : 'border-line bg-white hover:bg-surface-hover',
            )}
          >
            <Icon className={cn('mt-0.5 size-4 shrink-0', value === id ? 'text-brand' : 'text-ink-muted')} aria-hidden />
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-ink-primary">{title}</span>
              <span className="mt-0.5 block text-[11px] leading-4 text-ink-muted">{description}</span>
            </span>
          </button>
        ))}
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
            className="h-9 rounded-md border border-line bg-white px-3 text-sm text-ink-primary placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </label>
      )}
    </fieldset>
  );
}
