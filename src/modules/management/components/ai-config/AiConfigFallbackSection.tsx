import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { cn } from '@/shared/lib/utils';
import type { CreateAiConfigFormValues } from '../../../ai/validations/ai-config.schema';
import { AiFormField, AiFormSection, aiTextareaClass } from './AiConfigFormPrimitives';

interface Props {
  disabled: boolean;
  register: UseFormRegister<CreateAiConfigFormValues>;
  errors: FieldErrors<CreateAiConfigFormValues>;
}

/** Step 4 — the message students read when a request fails. */
export function AiConfigFallbackSection({ disabled, register, errors }: Props) {
  return (
    <AiFormSection
      step={4}
      title="Fallback message"
      hint="What students see when a request fails or the quota runs out."
      fill
    >
      <AiFormField
        label="Fallback message"
        error={errors.fallbackMessage?.message}
        hint="Keep it short — students read this more often than the prompt."
        className="flex min-h-0 flex-1 flex-col"
      >
        <textarea
          {...register('fallbackMessage')}
          disabled={disabled}
          placeholder="The system is busy. Please try again in a few minutes..."
          aria-label="Fallback message"
          className={cn(aiTextareaClass, 'min-h-0 flex-1 resize-none leading-relaxed')}
        />
      </AiFormField>
    </AiFormSection>
  );
}
