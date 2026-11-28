// Reply box of an in-progress ticket, with the way to cancel the request.

import { cn } from '@/shared/lib/utils';
import {
  studentDangerButtonClass,
  studentLabelClass,
  studentPrimaryButtonClass,
  studentTextareaClass,
} from '@/shared/components/learning/studentStyles';

interface TicketReplyBoxProps {
  value: string;
  error: string;
  sending: boolean;
  onChange: (value: string) => void;
  onSend: () => void;
  onCancelRequest: () => void;
}

export function TicketReplyBox({ value, error, sending, onChange, onSend, onCancelRequest }: TicketReplyBoxProps) {
  return (
    <div className="space-y-2 border-t border-line px-6 py-4">
      <label htmlFor="advising-reply" className={studentLabelClass}>
        Send a message to the advisor
      </label>
      <textarea
        id="advising-reply"
        rows={3}
        maxLength={10000}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        placeholder="Write the details you need help with..."
        className={studentTextareaClass(!!error)}
      />
      {error && <p className="text-[12px] text-red-600">{error}</p>}
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onCancelRequest} className={cn(studentDangerButtonClass, 'h-8 bg-transparent text-red-600 hover:bg-red-50')}>
          Cancel this request
        </button>
        <button type="button" onClick={onSend} disabled={sending} className={studentPrimaryButtonClass}>
          {sending ? 'Sending...' : 'Send message'}
        </button>
      </div>
    </div>
  );
}
