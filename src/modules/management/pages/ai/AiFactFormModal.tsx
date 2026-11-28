// Create or edit an official fact the AI advisor may quote; also used to approve a student's claim (reworded).
import { useEffect, useState, type FormEvent } from 'react';
import { BookBookmark } from '@phosphor-icons/react';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalBody, ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { studentInputClass, studentLabelClass, studentSelectClass, studentTextareaClass } from '@/shared/components/learning/studentStyles';
import { AI_FACT_CATEGORIES, type AiFactCategory, type SaveAiOfficialFact } from '../../../ai/types/ai-knowledge';

export interface AiFactFormValues extends SaveAiOfficialFact {}

const EMPTY: AiFactFormValues = {
  category: 'TUITION',
  title: '',
  content: '',
  courseCode: '',
  sourceUrl: '',
  effectiveFrom: '',
  validUntil: '',
  isActive: true,
};

export function AiFactFormModal({
  open,
  title,
  initial,
  submitLabel,
  busy,
  onClose,
  onSubmit,
}: {
  open: boolean;
  title: string;
  initial?: Partial<AiFactFormValues>;
  submitLabel: string;
  busy: boolean;
  onClose: () => void;
  onSubmit: (values: SaveAiOfficialFact) => void;
}) {
  const [values, setValues] = useState<AiFactFormValues>(EMPTY);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setValues({ ...EMPTY, ...initial });
      setError(null);
    }
  }, [open, initial]);

  const set = <K extends keyof AiFactFormValues>(key: K, value: AiFactFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!values.title.trim() || !values.content.trim()) {
      setError('Title and content are required.');
      return;
    }
    if (values.sourceUrl && !/^https?:\/\//i.test(values.sourceUrl.trim())) {
      setError('The source must be an http(s) link.');
      return;
    }
    if (values.effectiveFrom && values.validUntil && values.validUntil < values.effectiveFrom) {
      setError('"Valid until" must be after "Effective from".');
      return;
    }
    onSubmit({
      category: values.category,
      title: values.title.trim(),
      content: values.content.trim(),
      courseCode: values.courseCode?.trim() || null,
      sourceUrl: values.sourceUrl?.trim() || null,
      effectiveFrom: values.effectiveFrom || null,
      validUntil: values.validUntil || null,
      isActive: values.isActive,
    });
  };

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
        <ModalHeader
          title={title}
          description="The AI advisor quotes fees, deadlines and rules only from these facts, with their source and date."
          icon={<BookBookmark className="size-5" />}
          onClose={onClose}
        />
        <ModalBody className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={studentLabelClass}>Category</span>
              <select
                value={values.category}
                onChange={(e) => set('category', e.target.value as AiFactCategory)}
                className={studentSelectClass()}
              >
                {AI_FACT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={studentLabelClass}>Course code (optional)</span>
              <input
                value={values.courseCode ?? ''}
                onChange={(e) => set('courseCode', e.target.value.toUpperCase())}
                placeholder="Only for one course, e.g. JPD123"
                className={studentInputClass()}
              />
            </label>
          </div>
          <label className="block">
            <span className={studentLabelClass}>Title</span>
            <input
              value={values.title}
              onChange={(e) => set('title', e.target.value)}
              maxLength={200}
              placeholder="e.g. Tuition per term, K18 Software Engineering"
              className={studentInputClass()}
            />
          </label>
          <label className="block">
            <span className={studentLabelClass}>Content</span>
            <textarea
              value={values.content}
              onChange={(e) => set('content', e.target.value)}
              maxLength={2000}
              rows={4}
              placeholder="The exact figure or rule, e.g. 28,300,000 VND per term (12-24 credits)."
              className={studentTextareaClass()}
            />
          </label>
          <label className="block">
            <span className={studentLabelClass}>Source link</span>
            <input
              value={values.sourceUrl ?? ''}
              onChange={(e) => set('sourceUrl', e.target.value)}
              placeholder="https://..."
              className={studentInputClass()}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={studentLabelClass}>Effective from</span>
              <input
                type="date"
                value={values.effectiveFrom ?? ''}
                onChange={(e) => set('effectiveFrom', e.target.value)}
                className={studentInputClass()}
              />
            </label>
            <label className="block">
              <span className={studentLabelClass}>Valid until</span>
              <input
                type="date"
                value={values.validUntil ?? ''}
                onChange={(e) => set('validUntil', e.target.value)}
                className={studentInputClass()}
              />
            </label>
          </div>
          <label className="inline-flex items-center gap-2 text-[13px] text-ink-secondary">
            <input
              type="checkbox"
              checked={values.isActive !== false}
              onChange={(e) => set('isActive', e.target.checked)}
              className="size-4 accent-brand"
            />
            Active (the AI may use it)
          </label>
          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
        </ModalBody>
        <ModalFooter>
          <button type="button" onClick={onClose} className={modalButtonClass('secondary')}>
            Cancel
          </button>
          <button type="submit" disabled={busy} className={modalButtonClass('primary')}>
            {submitLabel}
          </button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
