// Student / Course Learning Plan: pick an enrolled course and manage its learning tasks.

import { ConfirmDialog } from '../../management/components/ConfirmDialog';
import { TaskFormModal } from '../components/learning-plan/TaskFormModal';
import {
  LearningPlanCourseSidebar,
  LearningPlanMobilePicker,
} from '../components/learning-plan/LearningPlanCourseSidebar';
import { LearningPlanTaskBoard } from '../components/learning-plan/LearningPlanTaskBoard';
import { toFormTask, useStudentLearningPlan } from '../hooks/useStudentLearningPlan';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { StudentPageHeader } from '@/shared/components/learning/StudentPageHeader';
import { studentPrimaryButtonClass } from '@/shared/components/learning/studentStyles';

export default function StudentLearningPlan() {
  const lp = useStudentLearningPlan();
  const courseLabel = lp.activeCourse
    ? `${lp.activeCourse.code} · ${lp.activeCourse.name}`
    : 'Choose a course';

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <StudentPageHeader
        eyebrow="Student / Learning Plan"
        title="Course Learning Plan"
        description="Pick one of your enrolled courses, break it into tasks with deadlines and resource links, then check them off."
      />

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

      <div className="grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <LearningPlanCourseSidebar
          options={lp.options}
          plans={lp.plans}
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
          goal={lp.goal}
          goalTouched={lp.goalTouched}
          today={lp.today}
          busy={lp.busy}
          savingGoal={lp.saveMutation.isPending}
          onNewTask={() => {
            lp.setEditingIndex(null);
            lp.setModalOpen(true);
          }}
          onGoalChange={(value) => {
            lp.setGoalDraft(value);
            lp.setGoalTouched(true);
          }}
          onSaveGoal={() => lp.persist(lp.tasks.map(toFormTask), lp.goal, 'Learning goal saved')}
          onToggleTask={lp.toggle}
          onEditTask={(index) => {
            lp.setEditingIndex(index);
            lp.setModalOpen(true);
          }}
          onDeleteTask={lp.setDeleteIndex}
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
