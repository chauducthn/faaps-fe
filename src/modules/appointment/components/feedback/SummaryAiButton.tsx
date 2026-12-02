// "Structure with AI" helper that rewrites rough session notes into a consultation summary draft.

import { useState } from 'react';
import { Sparkle, SpinnerGap } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { advisorCopilotApi } from '@/modules/advising/services/advisorCopilotApi';
import { apiMessage } from '@/shared/lib/apiMessage';

function toPlainSummary(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#+\s*/gm, '').replace(/^\s*\*\s+/gm, '- ').trim().slice(0, 5000);
}

export function SummaryAiButton({
  appointmentId,
  notes,
  onDraft,
}: {
  appointmentId: string;
  notes: string;
  onDraft: (value: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const empty = notes.trim().length === 0;

  const run = async () => {
    setBusy(true);
    try {
      const result = await advisorCopilotApi.draftSessionSummary(appointmentId, { rawNotes: notes.trim() });
      onDraft(toPlainSummary(result.content));
      if (result.fallback) toast.info('AI is not available right now; your notes were formatted with a template.');
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void run()}
      disabled={busy || empty}
      title={empty ? 'Type a few rough notes first' : 'Rewrite your notes as a structured summary'}
      className={
        'inline-flex h-7 items-center gap-1.5 rounded-md border border-line px-2 text-[11px] ' +
        'font-semibold text-ink-secondary transition-colors hover:bg-surface-hover ' +
        'disabled:cursor-not-allowed disabled:opacity-50'
      }
    >
      {busy ? <SpinnerGap className="size-3.5 animate-spin" aria-hidden /> : <Sparkle className="size-3.5" aria-hidden />}
      Structure with AI
    </button>
  );
}
