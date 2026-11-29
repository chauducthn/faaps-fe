import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ChatProposalCard } from './ChatProposalCard';
import type { AiPlanProposal } from '../types/ai-student';

const proposal: AiPlanProposal = {
  id: 'p1',
  status: 'PENDING',
  summary: 'Only JPD123 next term',
  changes: ['EXE101 Experiential Entrepreneurship 1: SP2027 -> SU2027'],
  warnings: ['SP2027 has only 3 credits'],
  terms: [{ semesterCode: 'SP2027', totalCredits: 3, courses: ['JPD123 Elementary Japanese 1-A1.2'] }],
  projectedGraduationTerm: 'SP2028',
};

const renderCard = (p: AiPlanProposal) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <ChatProposalCard proposal={p} conversationId="c1" />
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe('ChatProposalCard', () => {
  it('shows the move, the warnings and asks before applying', () => {
    renderCard(proposal);
    expect(screen.getByText('EXE101 Experiential Entrepreneurship 1')).toBeInTheDocument();
    expect(screen.getByText('SU2027')).toBeInTheDocument();
    expect(screen.getByText('SP2027 has only 3 credits')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Apply to my roadmap/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeEnabled();
  });

  it('names a Draft change and a grade update by what they change', () => {
    const { unmount } = renderCard({
      ...proposal,
      kind: 'DRAFT',
      changes: ['ECI101 Introduction to Electronic Components: Course Pool -> Draft'],
      terms: [],
      projectedGraduationTerm: null,
    });
    expect(screen.getByText('Proposed Draft change')).toBeInTheDocument();
    expect(screen.getByText('Draft')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Update my Draft/ })).toBeEnabled();
    unmount();

    renderCard({
      ...proposal,
      kind: 'GRADES',
      status: 'APPLIED',
      changes: ['PRF192 Practical Exam: — -> 7.5'],
      terms: [],
      projectedGraduationTerm: null,
    });
    expect(screen.getByText('Proposed grade update')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open Course Learning Plan' })).toHaveAttribute('href', '/student/learning-plan');
  });

  it('offers to add proposed learning tasks to the plan', () => {
    renderCard({
      ...proposal,
      kind: 'TASKS',
      changes: ['DCD301 + Install ModelSim and run a first testbench (due 2027-01-20)'],
      warnings: [],
      terms: [],
      projectedGraduationTerm: null,
    });
    expect(screen.getByText('Proposed learning tasks')).toBeInTheDocument();
    expect(screen.getByText('DCD301 + Install ModelSim and run a first testbench (due 2027-01-20)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Add to my plan/ })).toBeEnabled();
  });

  it('has no buttons once applied', () => {
    renderCard({ ...proposal, status: 'APPLIED' });
    expect(screen.getByText('Applied')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Apply/ })).not.toBeInTheDocument();
  });
});
