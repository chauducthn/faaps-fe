// Student / Course Learning Plan: pick an enrolled course and manage its learning tasks.

import { ConfirmDialog } from '../../management/components/ConfirmDialog';
import { TaskFormModal } from '../components/learning-plan/TaskFormModal';
import {
  LearningPlanCourseSidebar,
  LearningPlanMobilePicker,
} from '../components/learning-plan/LearningPlanCourseSidebar';
import { LearningPlanTaskBoard } from '../components/learning-plan/LearningPlanTaskBoard';
import { toFormTask, useStudentLearningPlan } from '../hooks/useStudentLearningPlan';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { studentAcademicService } from '../../academic/services/studentAcademicService';
import { useMyTranscript } from '../hooks/queries/useStudentQueries';
import { buildTranscriptMap } from '../components/curriculum/curriculumCourseHelpers';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { cn } from '@/shared/lib/utils';
import {
  studentPrimaryButtonClass,
  studentWorkspaceClass,
  studentWorkspaceGridClass,
} from '@/shared/components/learning/studentStyles';

export default function StudentLearningPlan() {
  const lp = useStudentLearningPlan();
  // Results per course, to colour the course list like the Curriculum "All" view (same queries, shared cache).
  const transcriptQuery = useMyTranscript();
  const equivalentsQuery = useQuery({
    queryKey: ['student', 'curriculum-equivalents'],
    queryFn: studentAcademicService.curriculumEquivalents,
    staleTime: 5 * 60_000,
    retry: false,
  });
  const transcriptByCode = useMemo(
    () => buildTranscriptMap(transcriptQuery.data, equivalentsQuery.data),
    [transcriptQuery.data, equivalentsQuery.data],
  );
  const courseLabel = lp.activeCourse
    ? `${lp.activeCourse.code} · ${lp.activeCourse.name}`
    : 'Choose a course';

  return (
    <div className={studentWorkspaceClass}>

      {lp.plansQuery.isError && (
        <InlineAlert tone="error" title="Unable to load your learning plans" role="alert">
          <span className="flex flex-wrap items-center gap-2">
            Your learning plans could not be loaded.
            <button type="button" onClick={() => lp.plansQuery.refetch()} className={studentPrimaryButtonClass}>
              Try again
            </button>
          </span>
        </InlineAlert>
      )}

      <LearningPlanMobilePicker
        options={lp.options}
        selectedCourseId={lp.selectedCourseId}
        disabled={lp.coursesQuery.isLoading || lp.options.length === 0}
        onSelect={lp.setSelectedCourseId}
      />

      {/* Three columns that each scroll on their own: the courses, the selected course, its tasks (or grades). */}
      <div
        className={cn(
          studentWorkspaceGridClass,
          'lg:grid-cols-[260px_minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_minmax(0,1fr)]',
        )}
      >
        <LearningPlanCourseSidebar
          options={lp.options}
          plans={lp.plans}
          transcriptByCode={transcriptByCode}
          selectedCourseId={lp.selectedCourseId}
          isLoading={lp.coursesQuery.isLoading}
          isError={lp.coursesQuery.isError}
          onSelect={lp.setSelectedCourseId}
          onRetry={() => lp.coursesQuery.refetch()}
        />

        <LearningPlanTaskBoard
          isLoading={lp.plansQuery.isLoading || lp.coursesQuery.isLoading}
          activeCourse={lp.activeCourse}
          activePlan={lp.activePlan}
          tasks={lp.tasks}
          openTasks={lp.openTasks}
          doneTasks={lp.doneTasks}
          completed={lp.completed}
          percent={lp.percent}
          goals={lp.goals}
          today={lp.today}
          busy={lp.busy}
          onNewTask={() => {
            lp.setEditingIndex(null);
            lp.setModalOpen(true);
          }}
          onSaveGoals={lp.saveGoals}
          onToggleTask={lp.toggle}
          onEditTask={(index) => {
            lp.setEditingIndex(index);
            lp.setModalOpen(true);
          }}
          onDeleteTask={lp.setDeleteIndex}
          onOpenCourse={lp.openCourseByCode}
        />
      </div>

      <TaskFormModal
        open={lp.modalOpen}
        initial={lp.editingIndex === null ? null : toFormTask(lp.tasks[lp.editingIndex])}
        courseLabel={courseLabel}
        saving={lp.saveMutation.isPending}
        onClose={() => {
          lp.setModalOpen(false);
          lp.setEditingIndex(null);
        }}
        onSubmit={lp.handleModalSubmit}
      />

      <ConfirmDialog
        open={lp.deleteIndex !== null}
        title="Delete this task?"
        message={
          lp.deleteIndex !== null && lp.tasks[lp.deleteIndex]
            ? `"${lp.tasks[lp.deleteIndex].title}" will be removed from this plan. This saves a new plan version immediately.`
            : 'This task will be removed from this plan.'
        }
        confirmLabel="Delete task"
        destructive
        isLoading={lp.saveMutation.isPending}
        onConfirm={lp.handleDelete}
        onCancel={() => lp.setDeleteIndex(null)}
      />
    </div>
  );
}
