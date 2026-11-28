import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { cn } from '@/shared/lib/utils';
import type { CreateAiConfigFormValues } from '../../../ai/validations/ai-config.schema';
import { AiFormField, AiFormSection, aiTextareaClass } from './AiConfigFormPrimitives';

interface Props {
  disabled: boolean;
  register: UseFormRegister<CreateAiConfigFormValues>;
  errors: FieldErrors<CreateAiConfigFormValues>;
}

/** Step 3 — the instructions handed to the model. */
export function AiConfigPromptSection({ disabled, register, errors }: Props) {
  return (
    <AiFormSection
      step={3}
      title="System prompt"
      hint="Role, tone and the rules the model must follow."
      fill
    >
      <AiFormField
        label="System prompt"
        error={errors.systemPrompt?.message}
        hint="Instruct the model as if you were briefing a colleague."
        className="flex min-h-0 flex-1 flex-col"
      >
        <textarea
          {...register('systemPrompt')}
          disabled={disabled}
          placeholder="You are the FAAPS academic assistant..."
          aria-label="System prompt"
          className={cn(aiTextareaClass, 'min-h-0 flex-1 resize-none font-mono leading-relaxed')}
        />
      </AiFormField>
    </AiFormSection>
  );
}
