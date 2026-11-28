// Course detail modal for AdvisorAcademicLookup.

import { BookOpenText } from '@phosphor-icons/react';
import { Modal } from '../../../../shared/components/ui/Modal';
import { ModalBody, ModalFooter, ModalHeader, modalButtonClass } from '../../../../shared/components/ui/ModalParts';
import { CourseWorkloadCard } from '../../../academic/components/CourseWorkloadCard';
import type { WorkloadLevel } from '../../../academic/types/course';
import type { LookupCourse } from '../../types/academic-lookup';

const formatCredits = (n: number) => `${n} cr`;

export function CourseLookupModal({
  course,
  onClose,
  onOpenCourse,
  onOverrideWorkload,
  isSavingWorkload = false,
}: {
  course: LookupCourse | null;
  onClose: () => void;
  onOpenCourse: (code: string) => void;
  onOverrideWorkload?: (level: WorkloadLevel | 'AUTO') => Promise<unknown>;
  isSavingWorkload?: boolean;
}) {
  if (!course) return null;

  return (
    <Modal open={!!course} onClose={onClose} title={`Course ${course.code}`} className="max-w-2xl">
      <ModalHeader
        title={course.name}
        description={`${course.category} · ${formatCredits(course.credits)} · ${course.code}`}
        icon={<BookOpenText />}
        tone="brand"
        onClose={onClose}
      />

      <ModalBody className="space-y-4 bg-surface-page">
        <CourseWorkloadCard
          workload={course.workload}
          onOverride={onOverrideWorkload}
          isSaving={isSavingWorkload}
        />

        <section className="rounded-lg border border-line bg-white p-5">
          <h3 className="text-sm font-semibold tracking-tight text-ink-primary">Description</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{course.description}</p>
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          <section className="rounded-lg border border-line bg-white p-5">
            <h3 className="text-sm font-semibold tracking-tight text-ink-primary">Objectives</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{course.objectives}</p>
          </section>
          <section className="rounded-lg border border-line bg-white p-5">
            <h3 className="text-sm font-semibold tracking-tight text-ink-primary">Learning outcomes</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{course.learningOutcomes}</p>
          </section>
        </div>

        <section className="rounded-lg border border-line bg-white p-5">
          <h3 className="text-sm font-semibold tracking-tight text-ink-primary">
            Prerequisites{' '}
            {course.prerequisites.length > 0 && (
              <span className="ml-1 text-xs font-medium text-ink-muted">({course.prerequisites.length})</span>
            )}
          </h3>
          {course.prerequisites.length === 0 ? (
            <p className="mt-2 rounded-md bg-surface-page px-3 py-2.5 text-sm font-medium text-ink-muted">
              No prerequisites — sinh viên có thể đăng ký trực tiếp.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {course.prerequisites.map((p) => (
                <li
                  key={`${p.courseCode}-${p.groupNo}`}
                  className="flex flex-wrap items-center gap-2 rounded-md bg-surface-page px-3 py-2.5 text-sm"
                >
                  <button
                    type="button"
                    onClick={() => onOpenCourse(p.courseCode)}
                    className="font-semibold text-brand hover:underline"
                  >
                    {p.courseCode}
                  </button>
                  <span className="font-medium text-ink-secondary">{p.courseName}</span>
                  <span className="ml-auto inline-flex items-center gap-1.5">
                    <span className="inline-flex items-center rounded-sm bg-surface-page px-2 py-0.5 text-xs font-medium text-ink-secondary ring-1 ring-inset ring-line">
                      Group {p.groupNo}
                    </span>
                    {p.minimumScore !== null && (
                      <span className="inline-flex items-center rounded-sm bg-surface-page px-2 py-0.5 text-xs font-medium text-ink-secondary ring-1 ring-inset ring-line">
                        ≥ {p.minimumScore.toFixed(1)}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-sm italic text-ink-muted">
            Các môn cùng group là lựa chọn thay thế (chỉ cần 1); khác group phải hoàn thành tất cả.
          </p>
        </section>

        <section className="rounded-lg border border-line bg-white p-5">
          <h3 className="text-sm font-semibold tracking-tight text-ink-primary">Syllabus</h3>
          {course.syllabus.length === 0 ? (
            <p className="mt-2 rounded-md bg-surface-page px-3 py-2.5 text-sm font-medium text-ink-muted">
              Chưa có dữ liệu tuần học cho môn này.
            </p>
          ) : (
            <ol className="mt-3 space-y-3">
              {course.syllabus.map((w) => (
                <li key={w.week} className="flex gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-soft text-xs font-semibold text-brand-ink ring-1 ring-inset ring-brand/20">
                    {w.week}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink-primary">{w.topic}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-ink-secondary">{w.content}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </ModalBody>

      <ModalFooter>
        <button type="button" onClick={onClose} className={modalButtonClass('secondary')}>
          Close
        </button>
      </ModalFooter>
    </Modal>
  );
}
