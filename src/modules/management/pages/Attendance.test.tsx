import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import Attendance from './Attendance';
import { attendanceResult, maxAbsentSessions, type AttendanceImportPreview, type AttendanceRule, type CourseAttendanceOverride } from '../types/attendance';

// A stand-in for the backend, so the page can be driven end to end.
const api = vi.hoisted(() => ({
  defaultRule: { totalSessions: 20, minAttendancePercent: 80, warnAbsentSessions: 3 } as AttendanceRule,
  overrides: new Map<string, CourseAttendanceOverride>(),
  history: [] as { id: string; fileName: string; rowCount: number; warningCount: number; failCount: number; confirmedAt: string }[],
  nextPreview: null as AttendanceImportPreview | null,
  allRows: [] as AttendanceImportPreview['rows'],
  rowRequests: [] as { filter: string; page: number; size: number }[],
  deleted: [] as string[],
  previewError: null as Error | null,
}));
vi.mock('../services/attendance.service', async (importActual) => {
  const actual = await importActual<typeof import('../services/attendance.service')>();
  const names: Record<string, [string, string]> = { c1: ['PRF192', 'Programming Fundamentals'], c2: ['SWP391', 'Software Project'] };
  return {
    ...actual,
    attendanceService: {
      getDefaultRule: async () => ({ ...api.defaultRule }),
      saveDefaultRule: async (rule: AttendanceRule) => (api.defaultRule = { ...rule }),
      listOverrides: async () => [...api.overrides.values()],
      saveOverride: async (courseId: string, rule: AttendanceRule) => {
        const [courseCode, courseName] = names[courseId];
        const saved = { ...rule, courseId, courseCode, courseName, updatedAt: '' };
        api.overrides.set(courseId, saved);
        return saved;
      },
      removeOverride: async (courseId: string) => void api.overrides.delete(courseId),
      previewImport: async () => {
        if (api.previewError) throw api.previewError;
        return api.nextPreview as AttendanceImportPreview;
      },
      listImportRows: async (_id: string, params: { filter: string; page: number; size: number }) => {
        api.rowRequests.push(params);
        const items = api.allRows.filter((r) =>
          params.filter === 'ALL' ? true : params.filter === 'ERROR' ? !!r.error : !r.error && r.result === params.filter);
        return { items, page: params.page, pageSize: params.size, totalItems: items.length, totalPages: 1 };
      },
      downloadImportErrors: async () => new Blob(['csv']),
      confirmImport: async (id: string) => {
        const p = api.nextPreview as AttendanceImportPreview;
        const item = { id, fileName: p.fileName, rowCount: p.validRows, warningCount: p.warningRows,
          failCount: p.failRows, confirmedAt: '2026-11-20T00:00:00Z' };
        api.history.unshift(item);
        return item;
      },
      listImports: async () => [...api.history],
      bulkDeleteImports: async (ids: string[]) => {
        api.deleted.push(...ids);
        const before = api.history.length;
        api.history = api.history.filter((item) => !ids.includes(item.id));
        return before - api.history.length;
      },
      listRecords: async () => ({
        items: [
          {
            id: 'rec-1',
            studentId: 'stu-1',
            studentCode: 'CS215953',
            studentName: 'Pham Thanh Huy',
            studentEmail: 'huy.cs215953@fpt.edu.vn',
            majorCode: 'CF',
            cohortVersion: 'K21',
            semesterCode: 'FA2026',
            courseCode: 'JPD123',
            courseName: 'Elementary Japanese 1-A1.2',
            totalSessions: 30,
            absentSessions: 7,
            absentRate: 23.33,
            result: 'FAIL' as const,
            updatedAt: '2026-12-02T07:00:00Z',
          },
        ],
        page: 0,
        pageSize: 12,
        totalItems: 1,
        totalPages: 1,
        semesters: ['FA2026'],
      }),
      listStudentRecords: async () => [
        {
          id: 'rec-1',
          studentId: 'stu-1',
          studentCode: 'CS215953',
          studentName: 'Pham Thanh Huy',
          studentEmail: 'huy.cs215953@fpt.edu.vn',
          majorCode: 'CF',
          cohortVersion: 'K21',
          semesterCode: 'FA2026',
          courseCode: 'JPD123',
          courseName: 'Elementary Japanese 1-A1.2',
          totalSessions: 30,
          absentSessions: 7,
          absentRate: 23.33,
          result: 'FAIL' as const,
          updatedAt: '2026-12-02T07:00:00Z',
        },
      ],
    },
  };
});

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } }));

const listCourses = vi.fn();
vi.mock('../services/course.service', () => ({
  courseService: { list: (...args: unknown[]) => listCourses(...args) },
}));

const course = (id: string, code: string, name: string) => ({
  id,
  code,
  name,
  credits: 3,
  categoryId: 'cat',
  categoryCode: 'CAT',
  categoryName: 'Category',
  status: 'ACTIVE',
  prerequisiteCount: 0,
  usedInCurriculumCount: 0,
  createdAt: '',
  updatedAt: '',
});

function renderAt(path = '/admin/attendance') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Attendance />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const previewRow = (lineNumber: number, studentCode: string, absentSessions: number, result: 'OK' | 'WARNING' | 'FAIL' | null, error: string | null = null) =>
  ({ lineNumber, studentCode, semesterCode: 'FA25', courseCode: 'PRF192', totalSessions: 20, absentSessions, error, result });

beforeEach(() => {
  api.defaultRule = { totalSessions: 20, minAttendancePercent: 80, warnAbsentSessions: 3 };
  api.overrides.clear();
  api.history = [];
  api.deleted = [];
  api.nextPreview = null;
  api.previewError = null;
  api.allRows = [];
  api.rowRequests = [];
  listCourses.mockReset();
  listCourses.mockResolvedValue({
    items: [course('c1', 'PRF192', 'Programming Fundamentals'), course('c2', 'SWP391', 'Software Project')],
    page: 0,
    pageSize: 10,
    totalItems: 2,
    totalPages: 1,
  });
});

describe('attendance rules', () => {
  it('works out the allowed absences and the result', () => {
    const rule = { totalSessions: 20, minAttendancePercent: 80, warnAbsentSessions: 3 };
    expect(maxAbsentSessions(rule)).toBe(4);
    expect(attendanceResult(rule, 2)).toBe('OK');
    expect(attendanceResult(rule, 3)).toBe('WARNING');
    expect(attendanceResult(rule, 4)).toBe('WARNING');
    expect(attendanceResult(rule, 5)).toBe('FAIL');
  });
});

describe('Attendance page', () => {
  it('previews an upload with counts and the error rows first, then imports the valid rows into the history', async () => {
    const user = userEvent.setup();
    renderAt();
    expect(screen.getByRole('tab', { name: 'Import' })).toHaveAttribute('aria-selected', 'true');

    api.allRows = [previewRow(2, 'SE1', 1, 'OK'), previewRow(3, 'SE2', 3, 'WARNING'), previewRow(4, 'SE3', 9, 'FAIL'), previewRow(5, 'SE4', 1, null, 'Student not found')];
    api.nextPreview = {
      importId: 'imp-1',
      fileName: 'attendance.csv',
      totalRows: 4,
      validRows: 3,
      errorRows: 1,
      okRows: 1,
      warningRows: 1,
      failRows: 1,
      rowsFilter: 'ERROR',
      rows: [api.allRows[3]],
    };
    await user.upload(screen.getByLabelText('Upload attendance file'), new File(['x'], 'attendance.csv'));

    const panel = await screen.findByRole('region', { name: 'Import preview' });
    const filters = within(panel).getByRole('group', { name: 'Filter preview rows' });
    expect(within(filters).getByRole('button', { name: /Errors\s*1/ })).toHaveAttribute('aria-pressed', 'true');
    expect(within(filters).getByRole('button', { name: /All\s*4/ })).toBeInTheDocument();
    expect(within(filters).getByRole('button', { name: /Warning\s*1/ })).toBeInTheDocument();
    expect(within(filters).getByRole('button', { name: /Attendance fail\s*1/ })).toBeInTheDocument();
    // The first page came with the preview: no extra request for it.
    expect(within(panel).getByText('Student not found')).toBeInTheDocument();
    expect(api.rowRequests).toHaveLength(0);

    await user.click(within(filters).getByRole('button', { name: /Attendance fail\s*1/ }));
    expect(await within(panel).findByText('SE3')).toBeInTheDocument();
    expect(api.rowRequests).toEqual([{ filter: 'FAIL', page: 0, size: 50 }]);

    await user.click(within(panel).getByRole('button', { name: 'Import 3 valid rows' }));
    const history = screen.getByRole('region', { name: 'Import history' });
    expect(await within(history).findByText('attendance.csv')).toBeInTheDocument();
  });

  it('deletes the selected imports from the history after confirming', async () => {
    const user = userEvent.setup();
    api.history = [
      { id: 'a', fileName: 'fa25.xlsx', rowCount: 100, warningCount: 1, failCount: 0, confirmedAt: '2026-11-20T00:00:00Z' },
      { id: 'b', fileName: 'sp26.xlsx', rowCount: 200, warningCount: 0, failCount: 2, confirmedAt: '2026-11-21T00:00:00Z' },
      { id: 'c', fileName: 'su26.xlsx', rowCount: 300, warningCount: 0, failCount: 0, confirmedAt: '2026-11-22T00:00:00Z' },
    ];
    renderAt();
    const history = await screen.findByRole('region', { name: 'Import history' });
    await within(history).findByText('fa25.xlsx');
    expect(within(history).queryByRole('button', { name: /Delete selected/ })).not.toBeInTheDocument();

    await user.click(within(history).getByRole('checkbox', { name: 'Select import fa25.xlsx' }));
    await user.click(within(history).getByRole('checkbox', { name: 'Select import su26.xlsx' }));
    expect(within(history).getByText('2 selected')).toBeInTheDocument();
    await user.click(within(history).getByRole('button', { name: /Delete selected/ }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('400')).toBeInTheDocument();
    expect(within(dialog).getByText(/attendance records already imported are kept/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Delete 2 imports' }));

    await waitFor(() => expect(within(history).queryByText('fa25.xlsx')).not.toBeInTheDocument());
    expect(api.deleted).toEqual(['a', 'c']);
    expect(within(history).getByText('sp26.xlsx')).toBeInTheDocument();
    expect(within(history).queryByText(/selected/)).not.toBeInTheDocument();
  });

  it('shows why the server refused the file', async () => {
    const user = userEvent.setup();
    api.previewError = new Error('The file must start with the columns: Student ID, Semester, Course code, Total sessions, Absent sessions.');
    renderAt();
    await user.upload(screen.getByLabelText('Upload attendance file'), new File(['x'], 'attendance.xlsx'));
    expect(await screen.findByRole('alert')).toHaveTextContent(/must start with the columns/);
  });

  it('gives a course its own condition and can reset it to the default', async () => {
    const user = userEvent.setup();
    renderAt('/admin/attendance?tab=config');

    const table = await screen.findByRole('table');
    const row = (await within(table).findByText('SWP391')).closest('tr') as HTMLElement;
    expect(within(row).getByText('Default')).toBeInTheDocument();

    await user.click(within(row).getByRole('button', { name: 'Edit SWP391' }));
    const dialog = screen.getByRole('dialog');
    const sessions = within(dialog).getByLabelText('Total sessions');
    await user.clear(sessions);
    await user.type(sessions, '30');
    expect(within(dialog).getByText(/miss up to/)).toHaveTextContent('6 sessions');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const updated = within(screen.getByRole('table')).getByText('SWP391').closest('tr') as HTMLElement;
    expect(within(updated).getByText('Custom')).toBeInTheDocument();
    expect(within(updated).getByText('30')).toBeInTheDocument();

    await user.click(within(updated).getByRole('button', { name: 'Use default for SWP391' }));
    await waitFor(() => expect(within(within(screen.getByRole('table')).getByText('SWP391').closest('tr') as HTMLElement).getByText('Default')).toBeInTheDocument());
  });

  it('sets one condition on several selected courses at once and returns them to the default', async () => {
    const user = userEvent.setup();
    renderAt('/admin/attendance?tab=config');

    const table = await screen.findByRole('table');
    await within(table).findByText('SWP391');
    await user.click(within(table).getByRole('checkbox', { name: /PRF192/ }));
    await user.click(within(table).getByRole('checkbox', { name: /SWP391/ }));
    expect(screen.getByText('2 courses selected')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Set condition/ }));
    const dialog = screen.getByRole('dialog');
    const sessions = within(dialog).getByLabelText('Total sessions');
    await user.clear(sessions);
    await user.type(sessions, '30');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect([...api.overrides.keys()].sort()).toEqual(['c1', 'c2']);
    expect(api.overrides.get('c1')?.totalSessions).toBe(30);
    expect(screen.queryByText(/selected/)).not.toBeInTheDocument();

    await user.click(within(screen.getByRole('table')).getByRole('checkbox', { name: /PRF192/ }));
    await user.click(within(screen.getByRole('table')).getByRole('checkbox', { name: /SWP391/ }));
    await user.click(screen.getByRole('button', { name: 'Use default' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Use default' }));
    await waitFor(() => expect(api.overrides.size).toBe(0));
  });

  it('rejects a default condition that warns after more sessions than the course has', async () => {
    const user = userEvent.setup();
    renderAt('/admin/attendance?tab=config');
    const card = await screen.findByRole('region', { name: 'Default condition' });
    await user.click(await within(card).findByRole('button', { name: 'Edit default condition' }));
    const dialog = await screen.findByRole('dialog', { name: 'Default condition' });
    const warn = within(dialog).getByLabelText('Warn at (absences)');
    await user.clear(warn);
    await user.type(warn, '25');
    await user.click(within(dialog).getByRole('button', { name: 'Save default' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent(/cannot be more than the total sessions/);
  });

  it('sets the warning point to half of the allowed absences when sessions or minimum change', async () => {
    const user = userEvent.setup();
    renderAt('/admin/attendance?tab=config');
    const card = await screen.findByRole('region', { name: 'Default condition' });
    await user.click(await within(card).findByRole('button', { name: 'Edit default condition' }));
    const dialog = await screen.findByRole('dialog', { name: 'Default condition' });
    const total = within(dialog).getByLabelText('Total sessions');
    const warn = within(dialog).getByLabelText('Warn at (absences)');
    await user.clear(total);
    await user.type(total, '10');
    expect(warn).toHaveValue(1); // 80% of 10 → 2 absences allowed → warn at 1
    await user.clear(total);
    await user.type(total, '20');
    expect(warn).toHaveValue(2); // 4 absences allowed → warn at 2
  });

  it('lists student attendance records and opens per-student detail modal', async () => {
    const user = userEvent.setup();
    renderAt('/admin/attendance?tab=students');
    const table = await screen.findByRole('table');
    expect(await within(table).findByText('CS215953')).toBeInTheDocument();
    expect(within(table).getByText('JPD123')).toBeInTheDocument();

    await user.click(within(table).getByRole('button', { name: 'View attendance for CS215953' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/Pham Thanh Huy/)).toBeInTheDocument();
    expect(within(dialog).getByText('7 / 30')).toBeInTheDocument();
  });
});
