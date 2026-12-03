import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AcademicRule } from '../../../academic/types/academic-rule';
import RuleTable from './RuleTable';
import RuleFormModal from './RuleFormModal';

const RULES: AcademicRule[] = [
  {
    id: 'r1',
    ruleName: 'Semester GPA warning',
    policyType: 'GPA_WARNING',
    status: 'ACTIVE',
    condition: { min_gpa: 5, operator: '<', scope: 'semester_gpa' },
    restriction: {},
    approvalRequired: false,
    priority: 10,
    description: 'Warn students below 5.0',
    grade: 5,
    isActive: true,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'r2',
    ruleName: 'Credit cap per semester',
    policyType: 'MAX_CREDITS_PER_SEMESTER',
    status: 'DRAFT',
    condition: { max_credits: 24 },
    restriction: {},
    approvalRequired: true,
    priority: 5,
    description: null,
    grade: 24,
    isActive: false,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
];

const pagination = { pageIndex: 0, pageSize: 10 };

describe('Academic Rules table', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderTable = () =>
    render(
      <RuleTable
        data={RULES}
        totalRowCount={RULES.length}
        pagination={pagination}
        onPaginationChange={vi.fn()}
        onEdit={vi.fn()}
        onSetStatus={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

  it('shows the rule name, policy type, trigger/threshold, status and actions columns', async () => {
    renderTable();

    expect(await screen.findByText('Semester GPA warning')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Rule name/i })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Policy type/i })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Trigger \/ Threshold/i })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Status/i })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Actions/i })).toBeInTheDocument();
  });

  it('drops the curriculum and display message columns', async () => {
    renderTable();

    await screen.findByText('Semester GPA warning');
    expect(screen.queryByRole('columnheader', { name: /Curriculum/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: /Display Message/i })).not.toBeInTheDocument();
  });

  it('renders a human-readable threshold and scope for each rule', async () => {
    renderTable();

    await screen.findByText('Semester GPA warning');
    expect(screen.getByText('GPA < 5')).toBeInTheDocument();
    expect(screen.getByText('Semester GPA')).toBeInTheDocument();
    expect(screen.getByText('Max 24 credits')).toBeInTheDocument();
    expect(screen.getByText('Per semester')).toBeInTheDocument();
  });
});

describe('Academic Rules form', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderForm = (
    mode: 'create' | 'edit' | 'view',
    initial: AcademicRule | null = null,
    onSubmit = vi.fn(),
  ) => {
    render(
      <RuleFormModal open mode={mode} initial={initial} onClose={vi.fn()} onSubmit={onSubmit} />,
    );
    return onSubmit;
  };

  it('asks for a rule name and offers a policy type', async () => {
    renderForm('create');

    expect(await screen.findByLabelText(/Rule name/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Policy type')).toBeInTheDocument();
  });

  it('has no curriculum picker and no display message field', async () => {
    renderForm('create');

    await screen.findByLabelText(/Rule name/i);
    expect(screen.queryByLabelText('Curriculum')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Display message')).not.toBeInTheDocument();
  });

  const goToStep = async (count: number) => {
    for (let i = 0; i < count; i += 1) {
      await userEvent.click(screen.getByRole('button', { name: /^Next/ }));
    }
  };

  it('labels the GPA boundary as Grade on the trigger step', async () => {
    renderForm('create');

    await userEvent.type(await screen.findByLabelText(/Rule name/i), 'Low GPA');
    await goToStep(1);

    expect(await screen.findByLabelText('Grade')).toBeInTheDocument();
    expect(screen.queryByText('Threshold', { exact: true })).not.toBeInTheDocument();
  });

  it('labels credit limits as credits, not as a grade', async () => {
    renderForm('create');

    await userEvent.type(await screen.findByLabelText(/Rule name/i), 'Credit cap');
    await userEvent.selectOptions(screen.getByLabelText('Policy type'), 'MAX_CREDITS_PER_SEMESTER');
    await goToStep(1);

    expect(await screen.findByLabelText('Max credits')).toBeInTheDocument();
    expect(screen.queryByLabelText('Grade')).not.toBeInTheDocument();
  });

  it('requires a rule name before the wizard can move on', async () => {
    const onSubmit = vi.fn();
    renderForm('create', null, onSubmit);

    const name = await screen.findByLabelText(/Rule name/i);
    const next = screen.getByRole('button', { name: /^Next/ });
    expect(next).toBeDisabled();
    expect(screen.queryByRole('button', { name: /Create rule/i })).not.toBeInTheDocument();

    await userEvent.type(name, '   ');
    expect(next).toBeDisabled();

    await userEvent.type(name, 'My rule');
    await waitFor(() => expect(next).toBeEnabled());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits the rule name and grade without a curriculum', async () => {
    const onSubmit = vi.fn();
    renderForm('create', null, onSubmit);

    await userEvent.type(await screen.findByLabelText(/Rule name/i), 'My rule');
    await goToStep(3);

    const submit = screen.getByRole('button', { name: /Create rule/i });
    await waitFor(() => expect(submit).toBeEnabled());
    await userEvent.click(submit);

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0] as Record<string, unknown>;
    expect(payload).toMatchObject({ ruleName: 'My rule', grade: 5, status: 'DRAFT' });
    expect(payload).not.toHaveProperty('curriculumVersionId');
    expect(payload).not.toHaveProperty('displayMessage');
  });
});
