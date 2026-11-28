// AI Configuration modal — create, edit, and read-only view modes.
//
// A four-step wizard: Configuration, Limits, System prompt, Fallback. The admin moves
// through one group at a time, so a single screen never carries every field at once.
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '../../../../shared/components/ui/Modal';
import { createAiConfigSchema, type CreateAiConfigFormValues } from '../../../ai/validations/ai-config.schema';
import type { AiConfig } from '../../../ai/types/ai-config';
import { AiConfigFallbackSection } from './AiConfigFallbackSection';
import { AiConfigHeader } from './AiConfigHeader';
import { AiConfigIdentitySection } from './AiConfigIdentitySection';
import { AiConfigLimitsSection } from './AiConfigLimitsSection';
import { AiConfigPromptSection } from './AiConfigPromptSection';
import { AI_CONFIG_STEPS, AiConfigStepFooter, AiConfigStepNav } from './AiConfigStepChrome';
import { DEFAULT_AI_CONFIG_VALUES, useAiConfigFormReset } from './useAiConfigFormReset';

interface Props {
  open: boolean;
  mode: 'create' | 'edit' | 'view';
  initial?: AiConfig | null;
  isLoading?: boolean;
  onClose: () => void;
  onSubmit: (values: CreateAiConfigFormValues, apiKey?: string) => void;
}

export default function AiConfigForm({ open, mode, initial, isLoading, onClose, onSubmit }: Props) {
  const isCreate = mode === 'create';
  const readOnly = mode === 'view';
  const disabled = readOnly || !!isLoading;

  const {
    register, handleSubmit, reset, trigger, watch, setValue,
    formState: { errors },
  } = useForm<CreateAiConfigFormValues>({
    resolver: zodResolver(createAiConfigSchema),
    defaultValues: DEFAULT_AI_CONFIG_VALUES,
    mode: 'onChange',
  });

  const [step, setStep] = useState(1);
  const [apiKey, setApiKey] = useState('');
  const purpose = watch('purpose');
  const provider = watch('provider');
  const temperature = watch('temperature');
  const approvalActive = watch('isActive');
  const name = watch('name');

  useAiConfigFormReset({ open, initial, reset });

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setApiKey('');
  }, [open]);

  const title = isCreate
    ? 'New AI configuration'
    : readOnly
      ? (initial?.name ?? 'Configuration')
      : `Edit ${initial?.name ?? 'configuration'}`;

  const step1Valid = (name ?? '').trim().length >= 1 && !errors.name;
  // A read-only view may browse every group freely.
  const canAdvance = readOnly ? true : step === 1 ? step1Valid : true;

  /** Move forward only when the fields of the current group are valid. */
  const handleNext = async () => {
    if (!readOnly && step === 1 && !(await trigger(['name', 'provider', 'purpose', 'modelName']))) return;
    setStep((s) => Math.min(AI_CONFIG_STEPS.length, s + 1));
  };

  /**
   * Editing an existing configuration may browse any step freely — only creation
   * has to pass the configuration group first.
   */
  const handleJumpStep = async (target: number) => {
    if (target === step) return;
    if (target < step || !isCreate || readOnly) return setStep(target);
    if (!(await trigger(['name', 'provider', 'purpose', 'modelName']))) return;
    setStep(target);
  };

  const submit = handleSubmit((vals) => onSubmit(vals, apiKey.trim() || undefined));

  return (
    <Modal open={open} onClose={onClose} title={title} className="max-w-2xl">
      <form noValidate onSubmit={submit} className="flex min-h-0 flex-col">
        <AiConfigHeader title={title} readOnly={readOnly} initial={initial} onClose={onClose} />
        <AiConfigStepNav step={step} onJumpStep={(target) => void handleJumpStep(target)} />

        <div className="flex h-[384px] min-h-0 flex-col overflow-hidden bg-surface-page/40 px-6 py-5 text-[13px]">
          {step === 1 && (
            <div className="flex min-h-0 flex-1 flex-col">
              <AiConfigIdentitySection
                disabled={disabled}
                provider={provider}
                initial={initial}
                apiKey={apiKey}
                onApiKeyChange={setApiKey}
                approvalActive={!!approvalActive}
                setValue={setValue}
                readOnly={readOnly}
                register={register}
                errors={errors}
              />
            </div>
          )}
          {step === 2 && (
            <div className="flex min-h-0 flex-1 flex-col">
              <AiConfigLimitsSection
                purpose={purpose}
                temperature={temperature}
                disabled={disabled}
                register={register}
                watch={watch}
                setValue={setValue}
                errors={errors}
              />
            </div>
          )}
          {step === 3 && (
            <div className="flex min-h-0 flex-1 flex-col">
              <AiConfigPromptSection disabled={disabled} register={register} errors={errors} />
            </div>
          )}
          {step === 4 && (
            <div className="flex min-h-0 flex-1 flex-col">
              <AiConfigFallbackSection disabled={disabled} register={register} errors={errors} />
            </div>
          )}
        </div>

        <AiConfigStepFooter
          step={step}
          isCreate={isCreate}
          readOnly={readOnly}
          isLoading={isLoading}
          canAdvance={canAdvance}
          onBack={() => setStep((s) => Math.max(1, s - 1))}
          onClose={onClose}
          onNext={() => void handleNext()}
        />
      </form>
    </Modal>
  );
}
