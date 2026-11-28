import { useState } from 'react';
import type { FieldErrors, UseFormRegister, UseFormSetValue } from 'react-hook-form';
import { CaretDown as ChevronDown, Eye, EyeSlash, Key as KeyRound } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import type { AiConfig } from '../../../ai/types/ai-config';
import type { CreateAiConfigFormValues } from '../../../ai/validations/ai-config.schema';
import { AiFormField, AiFormSection, aiFieldClass, aiLabelClass, aiSelectClass } from './AiConfigFormPrimitives';

interface Props {
  disabled: boolean;
  provider: string;
  initial?: AiConfig | null;
  apiKey: string;
  onApiKeyChange: (val: string) => void;
  approvalActive: boolean;
  setValue: UseFormSetValue<CreateAiConfigFormValues>;
  readOnly: boolean;
  register: UseFormRegister<CreateAiConfigFormValues>;
  errors: FieldErrors<CreateAiConfigFormValues>;
}

/** Step 1 — identity, model and the credential that unlocks the configuration. */
export function AiConfigIdentitySection({
  disabled,
  provider,
  initial,
  apiKey,
  onApiKeyChange,
  approvalActive,
  setValue,
  readOnly,
  register,
  errors,
}: Props) {
  const [showKey, setShowKey] = useState(false);
  const isOpenRouter = provider === 'OPENROUTER';

  return (
    <AiFormSection
      step={1}
      title="Configuration identity"
      hint="Name, vendor, model and the credential that unlocks it."
      fill
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <AiFormField label="Name" required error={errors.name?.message}>
          <input
            {...register('name')}
            disabled={disabled}
            placeholder="Academic Advisor Chat"
            aria-label="Configuration name"
            className={aiFieldClass}
          />
        </AiFormField>
        <AiFormField label="Provider" required error={errors.provider?.message}>
          <div className="relative">
            <select {...register('provider')} disabled={disabled} aria-label="Provider" className={aiSelectClass}>
              <option value="GEMINI">Google AI Studio (Gemini)</option>
              <option value="OPENROUTER">OpenRouter</option>
              <option value="OTHER">Other</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" />
          </div>
        </AiFormField>
        <AiFormField label="Model name" required error={errors.modelName?.message} hint="Exact vendor model id.">
          <input
            {...register('modelName')}
            disabled={disabled}
            placeholder="gemini-3-flash-preview"
            aria-label="Model name"
            className={cn(aiFieldClass, 'font-mono')}
          />
        </AiFormField>
        <AiFormField label="Purpose" required error={errors.purpose?.message}>
          <div className="relative">
            <select {...register('purpose')} disabled={disabled} aria-label="Purpose" className={aiSelectClass}>
              <option value="CHAT">Chat</option>
              <option value="EMBEDDING">Embedding</option>
              <option value="OCR">OCR</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" />
          </div>
        </AiFormField>
      </div>

      <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex items-center gap-2">
            <label className={cn(aiLabelClass, 'mb-0')} htmlFor="ai-api-key">
              {isOpenRouter ? 'OpenRouter API Key' : 'Google AI Studio API Key'}
            </label>
            {initial?.hasApiKey && (
              <span className="rounded-sm bg-emerald-50 px-1.5 py-px font-mono text-[11px] font-medium text-emerald-700">
                {initial.apiKeyMasked ?? 'Configured'}
              </span>
            )}
          </div>
          {!readOnly ? (
            <div className="relative">
              <input
                id="ai-api-key"
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => onApiKeyChange(e.target.value)}
                disabled={disabled}
                placeholder={isOpenRouter ? 'sk-or-v1-…' : 'AIza…'}
                aria-label="Provider API key"
                className={cn(aiFieldClass, 'pr-9 font-mono text-xs')}
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-ink-subtle hover:text-ink-primary"
              >
                {showKey ? <EyeSlash className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          ) : (
            <div className="flex h-9 items-center rounded-md border border-line bg-surface-page px-3 text-xs text-ink-muted">
              {initial?.hasApiKey ? 'A key is stored' : 'No key stored'}
            </div>
          )}
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={!!approvalActive}
          aria-label="Active configuration"
          disabled={disabled}
          onClick={() => setValue('isActive', !approvalActive)}
          className="inline-flex h-9 shrink-0 items-center gap-2.5 rounded-md border border-line bg-white px-3 text-left transition-colors hover:border-ink-subtle/60 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span
            className={cn(
              'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
              approvalActive ? 'bg-brand' : 'bg-line',
            )}
          >
            <span
              className={cn(
                'inline-block size-3.5 rounded-full bg-white shadow-2xs transition-transform',
                approvalActive ? 'translate-x-[18px]' : 'translate-x-1',
              )}
            />
          </span>
          <span className="text-[13px] font-semibold text-ink-secondary">
            {approvalActive ? 'Active' : 'Inactive'}
          </span>
        </button>
      </div>
    </AiFormSection>
  );
}
