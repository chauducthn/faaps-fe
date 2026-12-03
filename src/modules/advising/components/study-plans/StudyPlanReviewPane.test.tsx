import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AdvisorStudyPlanDetail } from '../../types/study-plan';
import { StudyPlanReviewPane } from './StudyPlanReviewPane';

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
    issues: ['Heavy summer credit combination'],
  },
};

describe('StudyPlanReviewPane', () => {
  it('renders empty state when no request is selected', () => {
    render(
      <StudyPlanReviewPane
        selectedId=""
        detail={undefined}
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
        onResetDraft={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByText('No study plan selected')).toBeInTheDocument();
  });

  it('renders KPI tiles, student comment, warnings, semester tabs, and decision controls', async () => {
    render(
      <StudyPlanReviewPane
        selectedId="p1"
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
        onResetDraft={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByText('Pham Minh Nhat')).toBeInTheDocument();
    expect(screen.getByText('SE182965')).toBeInTheDocument();
    expect(screen.getByText('Please check if SWD392 works in summer.')).toBeInTheDocument();
    expect(screen.getByText('Heavy summer credit combination')).toBeInTheDocument();
    expect(screen.getByText('SP2027 – SU2027')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: 'SU2027' }));
    expect(screen.getByText('SWD392')).toBeInTheDocument();
    expect(screen.queryByText('EXE101')).not.toBeInTheDocument();
  });

  it('requires feedback comment before confirming rejection or revision', () => {
    render(
      <StudyPlanReviewPane
        selectedId="p1"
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
        onResetDraft={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Confirm rejection' })).toBeDisabled();
    expect(screen.getByText('Add written feedback above before submitting this decision.')).toBeInTheDocument();
  });

  it('renders read-only review outcome without submit footer when already reviewed', () => {
    const approvedDetail: AdvisorStudyPlanDetail = {
      ...baseDetail,
      plan: {
        ...baseDetail.plan,
        header: {
          ...baseDetail.plan.header,
          status: 'APPROVED',
          reviewedAt: '2026-12-03T12:00:00',
          reviewNotes: 'Looks balanced across both semesters.',
        },
      },
    };

    render(
      <StudyPlanReviewPane
        selectedId="p1"
        detail={approvedDetail}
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
        onResetDraft={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByText('Review outcome')).toBeInTheDocument();
    expect(screen.getByText('Looks balanced across both semesters.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Confirm/i })).not.toBeInTheDocument();
  });
});
