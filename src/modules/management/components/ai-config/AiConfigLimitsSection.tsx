import type { FieldErrors, UseFormRegister, UseFormSetValue, UseFormWatch } from 'react-hook-form';
import { cn } from '@/shared/lib/utils';
import type { CreateAiConfigFormValues } from '../../../ai/validations/ai-config.schema';
import {
  AiFormField,
  AiFormSection,
  AiStepperField,
  aiLabelClass,
  aiNoSpinClass,
} from './AiConfigFormPrimitives';

interface Props {
  purpose: string;
  temperature: number | undefined;
  disabled: boolean;
  register: UseFormRegister<CreateAiConfigFormValues>;
  watch: UseFormWatch<CreateAiConfigFormValues>;
  setValue: UseFormSetValue<CreateAiConfigFormValues>;
  errors: FieldErrors<CreateAiConfigFormValues>;
}

function describeTemperature(value: number | undefined): { label: string; tone: string } {
  const t = typeof value === 'number' && Number.isFinite(value) ? value : 0.5;
  if (t <= 0.3) return { label: 'Strict (0.0–0.3): deterministic, best for rules & grades', tone: 'text-emerald-700' };
  if (t <= 0.7) return { label: 'Balanced (0.35–0.7): recommended for academic advising', tone: 'text-brand-ink' };
  if (t <= 1.2) return { label: 'Creative (0.75–1.2): varied phrasing, higher risk of drift', tone: 'text-amber-700' };
  return { label: 'Very high (> 1.2): unpredictable, not recommended for advising', tone: 'text-red-600' };
}

/** Step 2 — generation parameters and request budget. */
export function AiConfigLimitsSection({
  purpose,
  temperature,
  disabled,
  register,
  watch,
  setValue,
  errors,
}: Props) {
  const tempInfo = describeTemperature(temperature);

  return (
    <AiFormSection
      step={2}
      title="Generation limits"
      hint="Strict numbers only — letters and negatives are rejected."
      fill
    >
      <div className="grid flex-1 content-start gap-4 sm:grid-cols-6">
        <div className="sm:col-span-4">
          <label className={aiLabelClass} htmlFor="ai-temperature">
            Temperature
          </label>
          <div className="flex items-center gap-3">
            <input
              id="ai-temperature-range"
              type="range"
              min={0}
              max={2}
              step={0.05}
              value={
                typeof temperature === 'number' && Number.isFinite(temperature) ? temperature : 0
              }
              disabled={disabled}
              onChange={(e) => setValue('temperature', Number(e.target.value), { shouldValidate: true })}
              aria-label="Temperature slider"
              className={cn(
                'h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-line accent-brand',
                'disabled:cursor-not-allowed disabled:opacity-60',
              )}
            />
            <input
              id="ai-temperature"
              type="number"
              min={0}
              max={2}
              step={0.05}
              inputMode="decimal"
              {...register('temperature', {
                setValueAs: (v) => (v === '' || v === null ? undefined : Number(v)),
              })}
              disabled={disabled}
              aria-label="Temperature"
              className={cn(aiNoSpinClass, 'w-20 text-center')}
            />
          </div>
          {errors.temperature?.message ? (
            <p className="mt-1 text-xs font-medium text-red-600">{errors.temperature.message}</p>
          ) : (
            <p className={cn('mt-1 text-[11px] font-medium', tempInfo.tone)}>{tempInfo.label}</p>
          )}
        </div>

        <AiFormField
          label="Daily request limit"
          error={errors.dailyRequestLimit?.message}
          hint="Empty = unlimited. E.g. 500 (demo), 2000 (class), 10000+ (campus)."
          className="sm:col-span-2"
        >
          <input
            type="number"
            min={1}
            max={1000000}
            inputMode="numeric"
            {...register('dailyRequestLimit', {
              setValueAs: (v) => (v === '' || v === null ? null : Number(v)),
            })}
            disabled={disabled}
            placeholder="5000"
            aria-label="Daily request limit"
            className={aiNoSpinClass}
          />
        </AiFormField>

        <AiStepperField
          label="Max tokens"
          hint="e.g. 4096"
          error={errors.maxTokens?.message}
          disabled={disabled}
          className="sm:col-span-3"
          inputProps={{
            ...register('maxTokens', { setValueAs: (v) => (v === '' || v === null ? undefined : Number(v)) }),
            min: 64,
            max: 32768,
            'aria-label': 'Max tokens',
          }}
          onStep={(dir) => {
            const cur = typeof watch('maxTokens') === 'number' ? (watch('maxTokens') as number) : 4096;
            setValue('maxTokens', Math.min(32768, Math.max(64, cur + dir * 512)), { shouldValidate: true });
          }}
        />

        <AiStepperField
          label="Timeout (s)"
          hint="5 – 120s"
          error={errors.timeoutSeconds?.message}
          disabled={disabled}
          className="sm:col-span-3"
          inputProps={{
            ...register('timeoutSeconds', { setValueAs: (v) => (v === '' || v === null ? undefined : Number(v)) }),
            min: 5,
            max: 120,
            'aria-label': 'Timeout seconds',
          }}
          onStep={(dir) => {
            const cur = typeof watch('timeoutSeconds') === 'number' ? (watch('timeoutSeconds') as number) : 30;
            setValue('timeoutSeconds', Math.min(120, Math.max(5, cur + dir * 5)), { shouldValidate: true });
          }}
        />

        {purpose === 'EMBEDDING' && (
          <div className="rounded-md border border-brand/20 bg-brand-soft px-3.5 py-2.5 text-xs leading-relaxed text-ink-secondary sm:col-span-6">
            Embedding configs ignore the prompt, temperature and fallback — they only build the vector index.
          </div>
        )}
      </div>
    </AiFormSection>
  );
}
