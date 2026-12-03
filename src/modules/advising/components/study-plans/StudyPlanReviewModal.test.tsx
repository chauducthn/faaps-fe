import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AdvisorStudyPlanDetail } from '../../types/study-plan';
import { StudyPlanReviewModal } from './StudyPlanReviewModal';

const baseDetail: AdvisorStudyPlanDetail = {
  studentId: 's1',
  studentCode: 'SE182965',
  studentName: 'Pham Minh Nhat',
  plan: {
    header: {
      id: 'p1',
      semesterId: 'sem1',
      semesterCode: 'SP2027',
      version: 1,
      status: 'SUBMITTED',
      planType: 'REGULAR',
      totalCredits: 6,
      previousPlanId: null,
      submittedAt: '2026-12-03T10:00:00',
      reviewedByUserId: null,
      reviewedAt: null,
      reviewNotes: null,
      studentNotes: 'Please check if SWD392 works in summer.',
      createdAt: '2026-12-03T10:00:00',
    },
    courses: [
      { id: 'c1', code: 'EXE101', name: 'Experiential Entrepreneurship', credits: 3, notes: 'SP2027' },
      { id: 'c2', code: 'SWD392', name: 'SW Architecture and Design', credits: 3, notes: 'SU2027' },
    ],
    issues: [],
  },
};

describe('StudyPlanReviewModal', () => {
  it('renders 2-column workspace with KPI tiles, semester filter tabs, student comment, and decision controls', async () => {
    render(
      <StudyPlanReviewModal
        open
        detail={baseDetail}
        detailLoading={false}
        detailError={false}
        onRetryDetail={vi.fn()}
        studentDetail={undefined}
        studentDetailLoading={false}
        courseByCode={new Map()}
        passedByCode={new Map()}
        decision="APPROVED"
        comment=""
        isSubmitting={false}
        onDecisionChange={vi.fn()}
        onCommentChange={vi.fn()}
        onSubmit={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('Pham Minh Nhat')).toBeInTheDocument();
    expect(screen.getByText('SE182965')).toBeInTheDocument();
    expect(screen.getByText('Please check if SWD392 works in summer.')).toBeInTheDocument();
    expect(screen.getByText('SP2027 – SU2027')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: 'SU2027' }));
    expect(screen.getByText('SWD392')).toBeInTheDocument();
    expect(screen.queryByText('EXE101')).not.toBeInTheDocument();
  });

  it('requires feedback comment before confirming rejection', () => {
    render(
      <StudyPlanReviewModal
        open
        detail={baseDetail}
        detailLoading={false}
        detailError={false}
        onRetryDetail={vi.fn()}
        studentDetail={undefined}
        studentDetailLoading={false}
        courseByCode={new Map()}
        passedByCode={new Map()}
        decision="REJECTED"
        comment=""
        isSubmitting={false}
        onDecisionChange={vi.fn()}
        onCommentChange={vi.fn()}
        onSubmit={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Confirm rejection' })).toBeDisabled();
  });
});
