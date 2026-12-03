// Dialogs for reaching out to a flagged student: send an email, acknowledge, and re-export ScheduleOutreachModal.

import { useState } from 'react';
import {
  CheckCircle,
  EnvelopeSimple,
  Sparkle,
  SpinnerGap,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalBody, ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { apiMessage } from '@/shared/lib/apiMessage';
import {
  studentInputClass,
  studentLabelClass,
  studentTextareaClass,
} from '@/shared/components/learning/studentStyles';
import type { AtRiskStudent } from '../../types/at-risk';
import {
  useAcknowledgeStudent,
  useEmailOutreach,
  useOutreachDraft,
} from '../../hooks/queries/useOutreach';

export { ScheduleOutreachModal } from './ScheduleOutreachModal';

export function EmailOutreachModal({ student, onClose }: { student: AtRiskStudent; onClose: () => void }) {
  const send = useEmailOutreach();
  const draft = useOutreachDraft();
  const [subject, setSubject] = useState('Checking in on your studies this term');
  const [message, setMessage] = useState('');
  const [touched, setTouched] = useState(false);
  const [usedFallback, setUsedFallback] = useState(false);

  const generate = () =>
    draft.mutate(student.id, {
      onSuccess: (result) => {
        setSubject(result.subject);
        setMessage(result.message);
        setUsedFallback(result.fallback);
      },
      onError: (error) => toast.error(apiMessage(error)),
    });

  const submit = () => {
    setTouched(true);
    if (!subject.trim() || !message.trim()) return;
    send.mutate(
      { studentId: student.id, subject: subject.trim(), message: message.trim() },
      {
        onSuccess: () => {
          toast.success('Email sent and logged as an advising session.');
          onClose();
        },
        onError: (error) => toast.error(apiMessage(error)),
      },
    );
  };

  return (
    <Modal open onClose={onClose} title="Advise by email">
      <ModalHeader
        icon={<EnvelopeSimple />}
        title="Advise by email"
        description={`To ${student.fullName ?? 'the student'} · ${student.studentCode}. It is saved in the advising history.`}
        onClose={onClose}
        actions={
          <button
            type="button"
            onClick={generate}
            disabled={draft.isPending}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-2.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-hover disabled:opacity-60"
          >
            {draft.isPending ? <SpinnerGap className="size-3.5 animate-spin" aria-hidden /> : <Sparkle className="size-3.5" aria-hidden />}
            Draft with AI
          </button>
        }
      />
      <ModalBody className="space-y-4">
        {usedFallback && (
          <InlineAlert tone="info">AI is not available right now, so a template based on the warning was used.</InlineAlert>
        )}
        <div>
          <label htmlFor="outreach-subject" className={studentLabelClass}>
            Subject
          </label>
          <input
            id="outreach-subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className={studentInputClass(touched && !subject.trim())}
          />
        </div>
        <div>
          <label htmlFor="outreach-message" className={studentLabelClass}>
            Message
          </label>
          <textarea
            id="outreach-message"
            rows={10}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your message, or select “Draft with AI” to start from the student's warning details."
            className={studentTextareaClass(touched && !message.trim())}
          />
        </div>
      </ModalBody>
      <ModalFooter start={<span className="text-xs text-ink-subtle">The student also gets an in-app notification.</span>}>
        <button type="button" onClick={onClose} className={modalButtonClass('secondary')}>
          Cancel
        </button>
        <button type="button" onClick={submit} disabled={send.isPending} className={modalButtonClass('primary')}>
          {send.isPending && <SpinnerGap className="size-4 animate-spin" aria-hidden />}
          Send email
        </button>
      </ModalFooter>
    </Modal>
  );
}

export function AcknowledgeModal({ student, onClose }: { student: AtRiskStudent; onClose: () => void }) {
  const acknowledge = useAcknowledgeStudent();
  const [note, setNote] = useState('');

  const submit = () =>
    acknowledge.mutate(
      { studentId: student.id, note: note.trim() },
      {
        onSuccess: () => {
          toast.success('Warning acknowledged.');
          onClose();
        },
        onError: (error) => toast.error(apiMessage(error)),
      },
    );

  return (
    <Modal open onClose={onClose} title="Acknowledge warning">
      <ModalHeader
        tone="neutral"
        icon={<CheckCircle />}
        title="Acknowledge warning"
        description="Marks the open warnings as seen. Live signals (attendance, failed courses) keep the student on the list until they change."
        onClose={onClose}
      />
      <ModalBody>
        <label htmlFor="outreach-note" className={studentLabelClass}>
          Note (optional)
        </label>
        <textarea
          id="outreach-note"
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Student had a medical leave; documents submitted."
          className={studentTextareaClass()}
        />
      </ModalBody>
      <ModalFooter>
        <button type="button" onClick={onClose} className={modalButtonClass('secondary')}>
          Cancel
        </button>
        <button type="button" onClick={submit} disabled={acknowledge.isPending} className={modalButtonClass('primary')}>
          {acknowledge.isPending && <SpinnerGap className="size-4 animate-spin" aria-hidden />}
          Acknowledge
        </button>
      </ModalFooter>
    </Modal>
  );
}
