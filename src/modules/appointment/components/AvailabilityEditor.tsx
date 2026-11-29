// Weekly availability editor: pick the weekdays, choose a window, add it.
//
// The editor lives inside the availability drawer, which already carries the title.
// The flow reads top to bottom: pick the weekdays to open, pick the start time and the
// end time, press "Add". The published slots are listed below, grouped by weekday.

import { useState } from 'react';
import { ArrowCounterClockwise as RotateCcw, FloppyDisk as Save } from '@phosphor-icons/react';
import type { AvailabilitySlot } from '../types/appointment';
import { AvailabilityAddPanel } from './availability/AvailabilityAddPanel';
import { AvailabilityDayRow } from './availability/AvailabilityDayRow';
import { WEEKDAYS, normalizeTime } from './availability/availabilityUtils';
import { useAvailabilityEditor } from './availability/useAvailabilityEditor';

interface AvailabilityEditorProps {
  /** The advisor's current weekly template, when it is already loaded. */
  initialSlots?: AvailabilitySlot[];
}

const TOOLBAR_BUTTON_CLASS =
  'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-[12px] ' +
  'font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ' +
  'disabled:cursor-not-allowed disabled:opacity-45';

const PRIMARY_BUTTON_CLASS =
  'inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md bg-brand px-3.5 text-[13px] ' +
  'font-semibold text-white transition-colors hover:bg-brand-hover ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

/** Configure the weekly availability published to students. */
export function AvailabilityEditor({ initialSlots }: AvailabilityEditorProps) {
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('10:00');

  const {
    enabled,
    addError,
    dirty,
    grouped,
    isSaving,
    toggleDay,
    addSlotsToDays,
    removeSlot,
    copyDayToWeekdays,
    handleReset,
    handleSave,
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
        isAdding={false}
        error={addError}
      />

      <div className="overflow-hidden rounded-lg border border-line bg-white">
        {WEEKDAYS.map((day, index) => (
          <AvailabilityDayRow
            key={day.value}
            day={day}
            isOn={enabled.has(day.value)}
            slots={grouped.get(day.value) ?? []}
            divided={index > 0}
            onToggle={toggleDay}
            onCopyToWeekdays={copyDayToWeekdays}
            onRemoveSlot={removeSlot}
          />
        ))}
      </div>

      <div className="flex flex-col gap-2.5 border-t border-line-soft pt-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
          {dirty ? (
            <p className="mr-auto text-[13px] font-semibold text-brand-ink">
              Unsaved changes — remember to save.
            </p>
          ) : null}
          <button type="button" onClick={handleReset} disabled={!dirty || isSaving} className={TOOLBAR_BUTTON_CLASS}>
            <RotateCcw className="size-3.5" aria-hidden />
            Reset
          </button>
          <button type="button" onClick={handleSave} disabled={isSaving || !dirty} className={PRIMARY_BUTTON_CLASS}>
            <Save className="size-4" aria-hidden />
            {isSaving ? 'Saving…' : 'Save availability'}
          </button>
        </div>
      </div>
    </div>
  );
}
