import { useEffect } from 'react';
import type { UseFormReset } from 'react-hook-form';
import type { AiConfig } from '../../../ai/types/ai-config';
import type { CreateAiConfigFormValues } from '../../../ai/validations/ai-config.schema';

export const DEFAULT_AI_CONFIG_VALUES: CreateAiConfigFormValues = {
  name: '',
  provider: 'GEMINI',
  modelName: 'gemini-3-flash-preview',
  purpose: 'CHAT',
  temperature: 0.4,
  maxTokens: 4096,
  retrievalTopK: 6,
  similarityThreshold: 0.72,
  timeoutSeconds: 30,
  dailyRequestLimit: 5000,
  systemPrompt: '',
  fallbackMessage: '',
  isActive: true,
};

function fromConfig(config: AiConfig): CreateAiConfigFormValues {
  return {
    name: config.name,
    provider: config.provider,
    modelName: config.modelName,
    purpose: config.purpose,
    temperature: config.temperature,
    maxTokens: config.maxTokens,
    retrievalTopK: config.retrievalTopK,
    similarityThreshold: config.similarityThreshold,
    timeoutSeconds: config.timeoutSeconds,
    dailyRequestLimit: config.dailyRequestLimit,
    systemPrompt: config.systemPrompt ?? '',
    fallbackMessage: config.fallbackMessage ?? '',
    isActive: config.isActive,
  };
}

/** Fills the form with the edited configuration, or with the defaults. */
export function useAiConfigFormReset({
  open,
  initial,
  reset,
}: {
  open: boolean;
  initial?: AiConfig | null;
  reset: UseFormReset<CreateAiConfigFormValues>;
}) {
  useEffect(() => {
    if (!open) return;
    if (initial) reset(fromConfig(initial));
    else reset(DEFAULT_AI_CONFIG_VALUES);
  }, [open, initial, reset]);
}
