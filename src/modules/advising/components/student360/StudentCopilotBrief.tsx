// src/modules/advising/components/student360/StudentCopilotBrief.tsx
// Panel "AI Advising Brief" trong tab Overview của Student 360 modal (Flow 4).
//
// BE đã có sẵn endpoint POST /advisor/ai/students/{studentId}/brief (role ADVISOR).
// Panel này cho phép cố vấn yêu cầu AI tóm tắt rủi ro học vụ + đề xuất điểm cần
// trao đổi với sinh viên, giúp mở đầu buổi tư vấn nhanh hơn.
//
// AI chỉ hỗ trợ tham khảo — cố vấn vẫn là người quyết định.

import { useState } from 'react';
import { Sparkle as Sparkles } from '@phosphor-icons/react';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { advisorCopilotApi } from '../../services/advisorCopilotApi';

interface Props {
  /** students.user_id của sinh viên đang xem. */
  studentId: string;
}

export default function StudentCopilotBrief({ studentId }: Props) {
  const [brief, setBrief] = useState<string | null>(null);
  const [isFallback, setIsFallback] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await advisorCopilotApi.generateStudentBrief(studentId);
      setBrief(result.content);
      setIsFallback(result.fallback);
    } catch (ex) {
      setError(ex instanceof Error ? ex.message : 'Could not generate the AI brief.');
      setBrief(null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="rounded-lg border border-line bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-ink-primary">
            <Sparkles className="size-4 text-brand" aria-hidden />
            AI Advising Brief
          </h3>
          <p className="mt-0.5 text-xs text-ink-muted">
            A quick read on this student&apos;s risk, discussion points and next-term plan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void generate()}
          disabled={isLoading}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-brand px-3.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {isLoading ? 'Generating...' : brief ? 'Regenerate' : 'Generate brief'}
        </button>
      </div>

      {error && (
        <div className="mt-3">
          <InlineAlert tone="error" role="alert">
            {error}
          </InlineAlert>
        </div>
      )}

      {brief && (
        <div className="mt-3 space-y-3">
          {isFallback && (
            <InlineAlert tone="warning" role="note">
              AI is not configured on the server, so this is a static summary of the student record.
            </InlineAlert>
          )}
          <div className="rounded-md border border-line bg-surface-page p-3.5">
            <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-ink-secondary">{brief}</p>
          </div>
        </div>
      )}
    </section>
  );
}
