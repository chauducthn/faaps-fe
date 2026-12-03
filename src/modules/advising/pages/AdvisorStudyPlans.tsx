// Contained 2-column Study Plan Reviews workspace: left request queue + right review info pane.

import { StudyPlansHeader } from '../components/study-plans/StudyPlansHeader';
import { StudyPlanList } from '../components/study-plans/StudyPlanListSection';
import { StudyPlanReviewPane } from '../components/study-plans/StudyPlanReviewPane';
import { useAdvisorStudyPlans } from '../hooks/useAdvisorStudyPlans';

export default function AdvisorStudyPlans() {
  const ws = useAdvisorStudyPlans();

  return (
    <div className="flex w-full flex-col gap-4">
      <StudyPlansHeader
        counts={ws.countsQuery.data ?? null}
        countsLoading={ws.countsQuery.isLoading}
        countsFailed={ws.countsQuery.isError}
        status={ws.status}
        onStatusChange={ws.switchStatus}
      />

      <div className="admin-fill">
        <div className="grid h-full min-h-0 flex-1 gap-4 overflow-y-auto lg:grid-cols-[380px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden xl:grid-cols-[410px_minmax(0,1fr)]">
          <StudyPlanList
            items={ws.filtered}
            selectedId={ws.activeId}
            isLoading={ws.plans.isLoading}
            isError={ws.plans.isError}
            search={ws.search}
            page={ws.page}
            totalPages={ws.plans.data?.totalPages ?? 0}
            onSearchChange={ws.setSearch}
            onPageChange={ws.setPage}
            onSelect={ws.selectPlan}
            onRetry={() => void ws.plans.refetch()}
          />

          <StudyPlanReviewPane
            selectedId={ws.activeId}
            detail={ws.detail.data}
            detailLoading={ws.detail.isLoading}
            detailError={ws.detail.isError}
            onRetryDetail={() => void ws.detail.refetch()}
            studentDetail={ws.studentDetail.data}
            studentDetailLoading={ws.studentDetail.isLoading}
            courseByCode={ws.courseByCode}
            passedByCode={ws.passedByCode}
            decision={ws.activeDecision}
            comment={ws.activeComment}
            errorMessage={ws.activeError}
            isSubmitting={ws.isSubmitting}
            onDecisionChange={ws.setDecision}
            onCommentChange={ws.setComment}
            onResetDraft={ws.resetDraft}
            onSubmit={ws.submit}
          />
        </div>
      </div>
    </div>
  );
}
