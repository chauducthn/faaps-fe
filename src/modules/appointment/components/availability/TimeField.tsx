// Typed HH:MM field for the availability editor.
//
// The advisor types the time instead of using the browser's time picker. Keystrokes
// are masked into `HH:MM` and impossible digits are refused as they are typed, so
// "80:00" or "25:00" can never appear: an hour digit above 2 becomes "0X" ("8" → "08"),
// the hour stops at 23 and the minutes at 59. The value is completed on blur
// ("9" → "09:00", "14" → "14:00").

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/shared/lib/utils';
import { isValidTime, normalizeTime } from './availabilityUtils';

const INPUT_CLASS =
  'h-9 w-full min-w-0 rounded-md border bg-white px-3 text-center text-[13px] font-medium tabular-nums text-ink-primary ' +
  'outline-none transition-colors placeholder:text-ink-subtle hover:border-ink-subtle/50 ' +
  'focus:border-brand focus:ring-2 focus:ring-brand/15';

/**
 * Masks raw keystrokes into a partial `HH:MM` string that is always on its way to a
 * real time of day (00:00 – 23:59). Digits that would make it impossible are dropped.
 */
export function maskTime(raw: string): string {
  let hour = '';
  let minutes = '';
  let colon = false;

  for (const ch of raw) {
    if (ch === ':') {
      if (hour.length === 1) hour = `0${hour}`;
      if (hour.length === 2) colon = true;
      continue;
    }
    if (!/\d/.test(ch)) continue;
    const d = Number(ch);

    if (hour.length === 0) {
      hour = d > 2 ? `0${d}` : ch;
    } else if (hour.length === 1) {
      if (Number(hour + ch) <= 23) hour += ch;
    } else if (minutes.length === 0) {
      if (d <= 5) minutes = ch;
    } else if (minutes.length === 1) {
      minutes += ch;
    }
  }

  if (hour.length < 2) return hour;
  return minutes || colon ? `${hour}:${minutes}` : hour;
}

interface TimeFieldProps {
  label: string;
  /** Committed `HH:MM` value, or '' when the text is not a time yet. */
  value: string;
  onChange: (value: string) => void;
}

export function TimeField({ label, value, onChange }: TimeFieldProps) {
  const [text, setText] = useState(value);
  const emitted = useRef(value);

  const emit = (next: string) => {
    emitted.current = next;
    onChange(next);
  };

  // Follow outside changes (e.g. a reset) without fighting the advisor while typing.
  useEffect(() => {
    if (value !== emitted.current) {
      emitted.current = value;
      setText(value);
    }
  }, [value]);

  const invalid = text !== '' && !isValidTime(normalizeTime(text));

  return (
    <label className="flex min-w-0 flex-1 items-center gap-2">
      <span className="shrink-0 text-[12px] font-medium text-ink-muted">{label}</span>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="HH:MM"
        maxLength={5}
        value={text}
        onChange={(e) => {
          const next = maskTime(e.target.value);
          setText(next);
          emit(isValidTime(next) ? next : '');
        }}
        onBlur={() => {
          const normalized = normalizeTime(text);
          if (normalized) setText(normalized);
          emit(normalized);
        }}
        aria-label={`${label} time`}
        aria-invalid={invalid || undefined}
        className={cn(
          INPUT_CLASS,
          invalid ? 'border-red-700/60 focus:border-red-700/60 focus:ring-red-700/15' : 'border-line',
        )}
      />
    </label>
  );
}
