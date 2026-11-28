// Modal for creating or editing a single learning task: title, description, deadline and resource link.
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ListChecks } from '@phosphor-icons/react';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalBody, ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import {
  MAX_TASK_DESCRIPTION,
  MAX_TASK_TITLE,
  MAX_TASK_URL,
  learningTaskSchema,
  type LearningTaskFormValues,
} from '../../validations/learningPlan.schema';
import { studentInputClass, studentLabelClass } from '@/shared/components/learning/studentStyles';

const EMPTY: LearningTaskFormValues = { title: '', description: '', dueDate: '', resourceUrl: '' };

interface TaskFormModalProps {
  open: boolean;
  initial: LearningTaskFormValues | null;
  courseLabel: string;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: LearningTaskFormValues) => void;
}

export function TaskFormModal({ open, initial, courseLabel, saving, onClose, onSubmit }: TaskFormModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<LearningTaskFormValues>({
    resolver: zodResolver(learningTaskSchema),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    if (open) reset(initial ?? EMPTY);
  }, [open, initial, reset]);

  const title = watch('title') ?? '';
  const description = watch('description') ?? '';
  const resourceUrl = watch('resourceUrl') ?? '';

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit task' : 'New task'}>
      <ModalHeader
        icon={<ListChecks />}
        tone="brand"
        title={initial ? 'Edit task' : 'New task'}
        description={courseLabel}
        onClose={onClose}
        closeDisabled={saving}
      />

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col">
        <ModalBody className="space-y-4">
          <div>
            <label htmlFor="task-title" className={studentLabelClass}>
              Title <span className="text-red-600">*</span>
            </label>
            <input
              id="task-title"
              {...register('title')}
              disabled={saving}
              aria-invalid={!!errors.title}
              placeholder="Example: Summarize chapter 4 key terms"
              maxLength={MAX_TASK_TITLE}
              className={studentInputClass(!!errors.title)}
            />
            <div className="mt-1 flex justify-between gap-2">
              <p className="text-[11px] text-red-600">{errors.title?.message}</p>
              <p className="text-[11px] tabular-nums text-ink-subtle">
                {title.length}/{MAX_TASK_TITLE}
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="task-description" className={studentLabelClass}>
              Description
            </label>
            <textarea
              id="task-description"
              {...register('description')}
              disabled={saving}
              aria-invalid={!!errors.description}
              rows={4}
              placeholder="What exactly needs to be done?"
              maxLength={MAX_TASK_DESCRIPTION}
              className={`${studentInputClass(!!errors.description)} h-auto resize-none py-2`}
            />
            <div className="mt-1 flex justify-between gap-2">
              <p className="text-[11px] text-red-600">{errors.description?.message}</p>
              <p className="text-[11px] tabular-nums text-ink-subtle">
                {description.length}/{MAX_TASK_DESCRIPTION}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="task-due-date" className={studentLabelClass}>
                Deadline
              </label>
              <input
                id="task-due-date"
                {...register('dueDate')}
                disabled={saving}
                aria-invalid={!!errors.dueDate}
                type="date"
                className={studentInputClass(!!errors.dueDate)}
              />
              <p className="mt-1 text-[11px] text-red-600">{errors.dueDate?.message}</p>
            </div>

            <div>
              <label htmlFor="task-resource-url" className={studentLabelClass}>
                Resource link
              </label>
              <input
                id="task-resource-url"
                {...register('resourceUrl')}
                disabled={saving}
                aria-invalid={!!errors.resourceUrl}
                type="url"
                inputMode="url"
                placeholder="https://example.com/notes"
                maxLength={MAX_TASK_URL}
                className={studentInputClass(!!errors.resourceUrl)}
              />
              <div className="mt-1 flex justify-between gap-2">
                <p className="text-[11px] text-red-600">{errors.resourceUrl?.message}</p>
                <p className="text-[11px] tabular-nums text-ink-subtle">
                  {resourceUrl.length}/{MAX_TASK_URL}
                </p>
              </div>
            </div>
          </div>
        </ModalBody>

        <ModalFooter>
          <button type="button" onClick={onClose} disabled={saving} className={modalButtonClass('secondary')}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={modalButtonClass('primary')}>
            {saving ? 'Saving...' : initial ? 'Save changes' : 'Add task'}
          </button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
