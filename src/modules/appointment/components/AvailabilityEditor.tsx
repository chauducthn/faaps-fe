// Weekly availability editor: pick the weekdays, choose a window, add it.
//
// The editor lives inside the availability drawer, which already carries the title.
// The flow reads top to bottom: pick the weekdays to open, type the start and end time,
// press "Add". Touching or overlapping windows on a day are merged. The published
// windows are listed below, one dropdown per weekday. Every change is saved
// automatically; Reset (next to Add) clears every day and offers an undo.

import { useState } from 'react';
import { CheckCircle, CircleNotch, WarningCircle } from '@phosphor-icons/react';
import { toast } from 'sonner';
import type { AvailabilitySlot } from '../types/appointment';
import { AvailabilityAddPanel } from './availability/AvailabilityAddPanel';
import { AvailabilityDayRow } from './availability/AvailabilityDayRow';
import { WEEKDAYS, normalizeTime } from './availability/availabilityUtils';
import { useAvailabilityEditor } from './availability/useAvailabilityEditor';
import type { SaveState } from './availability/useAvailabilityEditor';

interface AvailabilityEditorProps {
  /** The advisor's current weekly template, when it is already loaded. */
  initialSlots?: AvailabilitySlot[];
}

function SaveStatus({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  if (state === 'idle') return null;
  return (
    <p role="status" className="flex items-center justify-end gap-1.5 text-[11px] text-ink-subtle">
      {state === 'saving' && (
        <>
          <CircleNotch className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden />
          Saving…
        </>
      )}
      {state === 'saved' && (
        <>
          <CheckCircle className="size-3.5" aria-hidden />
          All changes saved
        </>
      )}
      {state === 'error' && (
        <>
          <WarningCircle className="size-3.5 text-red-700" aria-hidden />
          <span className="text-red-700">Couldn’t save.</span>
          <button
            type="button"
            onClick={onRetry}
            className="font-semibold text-ink-secondary underline-offset-2 hover:text-ink-primary hover:underline"
          >
            Retry
          </button>
        </>
      )}
    </p>
  );
}

/** Configure the weekly availability published to students. */
export function AvailabilityEditor({ initialSlots }: AvailabilityEditorProps) {
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('10:00');

  const {
    enabled,
    addError,
    grouped,
    saveState,
    toggleDay,
    addSlotsToDays,
    removeSlot,
    handleReset,
    restore,
    retrySave,
  } = useAvailabilityEditor(initialSlots);

  const toggleSelectedDay = (day: number) =>
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b),
    );

  const handleAdd = () => {
    const from = normalizeTime(start);
    const to = normalizeTime(end);
    if (!from || !to) return;
    addSlotsToDays(selectedDays as AvailabilitySlot['dayOfWeek'][], from, to);
    setSelectedDays([]);
  };

  // Reset returns the editor to a clean slate: every day closed, nothing bookable.
  // It is saved right away, so the toast offers an undo.
  const handleResetAll = () => {
    const previous = handleReset();
    setSelectedDays([]);
    setStart('09:00');
    setEnd('10:00');
    if (previous.slots.length > 0) {
      toast('Availability cleared', {
        description: 'Every day is closed.',
        action: { label: 'Undo', onClick: () => restore(previous) },
      });
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <AvailabilityAddPanel
        selectedDays={selectedDays}
        onToggleDay={toggleSelectedDay}
        start={start}
        onStartChange={setStart}
        end={end}
        onEndChange={setEnd}
        onAdd={handleAdd}
        onReset={handleResetAll}
        isAdding={false}
        error={addError}
      />

      <div className="rounded-lg border border-line bg-white">
        {WEEKDAYS.map((day, index) => (
          <AvailabilityDayRow
            key={day.value}
            day={day}
            isOn={enabled.has(day.value)}
            slots={grouped.get(day.value) ?? []}
            divided={index > 0}
            onToggle={toggleDay}
            onRemoveSlot={removeSlot}
          />
        ))}
      </div>

      <SaveStatus state={saveState} onRetry={retrySave} />
    </div>
  );
}
