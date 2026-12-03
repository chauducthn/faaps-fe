import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AdvisingReports from './AdvisingReports';

const { advisorRow } = vi.hoisted(() => ({
  advisorRow: (i: number) => ({
    advisorId: `a${i}`,
    fullName: `Advisor ${String(i).padStart(2, '0')}`,
    email: `advisor${i}@fpt.edu.vn`,
    assignedStudents: i,
    completedSessions: 30 - i,
    emailOutreaches: 1,
    pendingRequests: i % 5 === 0 ? 2 : 0,
    noShowSessions: 0,
    studentRating: 4.5,
    timelyReports: 3,
    completedForReports: 4,
  }),
}));

vi.mock('../services/advising-report.service', () => ({
  advisingReportService: {
    getSemesters: vi.fn().mockResolvedValue([{ id: 'sem1', code: 'FA25', name: 'Fall 2025' }]),
    getOverview: vi.fn().mockResolvedValue({
      semesterId: null, semesterCode: 'ALL', totalStudents: 500, atRiskStudents: 40, contactedAtRisk: 30,
      coverageRate: 75, totalSessions: 100, onlineSessions: 60, offlineSessions: 30, emailSessions: 10,
      completedSessions: 80, noShowSessions: 5,
    }),
    getByAdvisor: vi.fn().mockResolvedValue(Array.from({ length: 23 }, (_, i) => advisorRow(i + 1))),
    getSemesterTrend: vi.fn().mockResolvedValue([]),
    exportCsv: vi.fn(),
  },
}));

vi.mock('@/modules/advising/services/advisingAnalyticsService', () => ({
  advisingAnalyticsService: {
    effectiveness: vi.fn().mockResolvedValue([
      {
        advisorId: 'a1', advisorName: 'Effective Advisor', email: 'eff@fpt.edu.vn', totalSessions: 10,
        completedSessions: 8, noShowRate: 10, averageStudentRating: 4.8, improvedRate: 50, declinedRate: 0,
        averageConfirmHours: 2, onTimeReportRate: 90,
      },
    ]),
    sessions: vi.fn().mockResolvedValue({ content: [], totalElements: 0, totalPages: 0, page: 0, size: 10 }),
    advisorDetail: vi.fn(),
    detail: vi.fn(),
    exportExcel: vi.fn(),
  },
}));

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdvisingReports />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AdvisingReports', () => {
  it('opens on the advisor breakdown and paginates it ten rows at a time', async () => {
    renderPage();
    expect(await screen.findByText('Advisor 01')).toBeInTheDocument();
    expect(screen.getByText('1–10 of 23 rows')).toBeInTheDocument();
    expect(screen.queryByText('Advisor 11')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(await screen.findByText('Advisor 11')).toBeInTheDocument();
    expect(screen.getByText('11–20 of 23 rows')).toBeInTheDocument();
  });

  it('returns to the first page when a filter narrows the list', async () => {
    renderPage();
    await screen.findByText('Advisor 01');
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await userEvent.click(screen.getByRole('button', { name: /with pending/i }));
    expect(screen.getByText('1–4 of 4 rows')).toBeInTheDocument();
  });

  it('switches to the appointment effectiveness table and hides the breakdown', async () => {
    renderPage();
    await screen.findByText('Advisor 01');
    const tabs = screen.getByRole('tablist', { name: 'Advising report sections' });
    await userEvent.click(within(tabs).getByRole('tab', { name: /appointment effectiveness/i }));

    expect(await screen.findByText('Effective Advisor')).toBeInTheDocument();
    expect(screen.queryByText('Advisor 01')).not.toBeInTheDocument();
    expect(screen.getByText('1–1 of 1 rows')).toBeInTheDocument();
    expect(within(tabs).getByRole('tab', { name: /appointment effectiveness/i })).toHaveAttribute('aria-selected', 'true');
  });
});
