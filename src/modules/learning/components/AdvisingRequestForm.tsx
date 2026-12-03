// Form to send an advising request.
//
// Ticket system (helpdesk): the student does NOT need an assigned advisor — the
// request goes into the shared queue and any available advisor can claim it.

import { cn } from '@/shared/lib/utils';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { PaperPlaneTilt as Send } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { studentService } from '../services/studentService';
import { apiMessage } from '../../../shared/lib/apiMessage';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import {
  studentInputClass,
  studentLabelClass,
  studentPrimaryButtonClass,
  studentTextareaClass,
} from '@/shared/components/learning/studentStyles';
import { advisingRequestSchema, type AdvisingRequestFormValues } from '../validations/advisingRequest.schema';

const MAX_TITLE = 255;
const MAX_DESCRIPTION = 10000;

export function AdvisingRequestForm({
  disabled,
  disabledReason,
  onSubmitted,
}: {
  disabled?: boolean;
  disabledReason?: string;
  /** Called after a successful submit — the parent page uses it to show the "queued" notice. */
  onSubmitted?: () => void | Promise<void>;
}) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<AdvisingRequestFormValues>({
    resolver: zodResolver(advisingRequestSchema),
    defaultValues: { title: '', description: '' },
  });

  const title = watch('title') ?? '';
  const description = watch('description') ?? '';
  const isLocked = disabled ?? false;

  const onSubmit = handleSubmit(async (values) => {
    try {
      await studentService.createAdvisingRequest({
        requestType: 'OTHER',
        title: values.title,
        description: values.description,
      });
      toast.success('Advising request submitted');
      reset({ title: '', description: '' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['student', 'advising-requests'] }),
        queryClient.invalidateQueries({ queryKey: ['student', 'assignment'] }),
      ]);
      await onSubmitted?.();
    } catch (error) {
      toast.error(apiMessage(error));
    }
  });

  // Fills its rail: the Details box takes the leftover height so there is no dead space under Submit.
  return (
    <section className="flex flex-1 flex-col">
      <h2 className="text-sm font-semibold text-ink-primary">Send Advising Request</h2>
      <p className="mt-0.5 text-[13px] text-ink-muted">
        Describe the issue clearly so an advisor can respond faster and more accurately.
      </p>

      {isLocked && disabledReason && (
        <div className="mt-3">
          <InlineAlert tone="info" role="status">
            {disabledReason}
          </InlineAlert>
        </div>
      )}

      <form noValidate onSubmit={onSubmit} className="mt-4 flex flex-1 flex-col gap-4">
        <div>
          <label htmlFor="advising-title" className={studentLabelClass}>
            Title <span className="text-red-600">*</span>
          </label>
          <input
            id="advising-title"
            {...register('title')}
            disabled={isLocked}
            aria-invalid={!!errors.title}
            placeholder="Example: Review my Semester 7 study plan"
            maxLength={MAX_TITLE}
            className={studentInputClass(!!errors.title)}
          />
          <div className="mt-1 flex justify-between gap-2">
            <p className="text-[11px] text-red-600">{errors.title?.message}</p>
            <p className="text-[11px] text-ink-subtle">
              {title.length}/{MAX_TITLE}
            </p>
          </div>
        </div>

        <div className="flex flex-1 flex-col">
          <label htmlFor="advising-description" className={studentLabelClass}>
            Details <span className="text-red-600">*</span>
          </label>
          <textarea
            id="advising-description"
            {...register('description')}
            disabled={isLocked}
            aria-invalid={!!errors.description}
            rows={6}
            placeholder="Describe what you need advice about..."
            maxLength={MAX_DESCRIPTION}
            className={cn(studentTextareaClass(!!errors.description), 'min-h-36 flex-1')}
          />
          <div className="mt-1 flex justify-between gap-2">
            <p className="text-[11px] text-red-600">{errors.description?.message}</p>
            <p className="text-[11px] text-ink-subtle">
              {description.length}/{MAX_DESCRIPTION}
            </p>
          </div>
        </div>

        <button type="submit" disabled={isLocked || isSubmitting} className={studentPrimaryButtonClass}>
          <Send className="size-4" aria-hidden />
          {isSubmitting ? 'Submitting...' : 'Submit Request'}
        </button>
      </form>
    </section>
  );
}
