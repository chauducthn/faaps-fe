import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { academicBlockService, type AcademicBlockConfigView } from '../../services/academic-block.service';
import { AcademicBlockLimitsTab } from './AcademicBlockLimitsTab';

vi.mock('../../services/academic-block.service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/academic-block.service')>();
  return {
    ...actual,
    academicBlockService: {
      ...actual.academicBlockService,
      getAdminConfig: vi.fn(),
      deleteBlock: vi.fn(),
    },
  };
});

const MOCK_CONFIG: AcademicBlockConfigView = {
  limits: {
    maxCreditsPerSemester: 21,
    maxCoursesPerSemester: 7,
    prepPartsPerSemester: 2,
  },
  blocks: [
    {
      id: 'b1',
      code: 'BLOCK_10W',
      name: 'Block 10W (Main Term)',
      blockType: 'MAIN',
      durationWeeks: 10,
      maxCourses: 6,
      maxCredits: 18,
      sortOrder: 1,
      active: true,
      description: 'Main 10-week term',
    },
    {
      id: 'b2',
      code: 'BLOCK_5W',
      name: 'Block 5W (Half-Term)',
      blockType: 'FAST',
      durationWeeks: 5,
      maxCourses: 3,
      maxCredits: 9,
      sortOrder: 2,
      active: false,
      description: 'Accelerated 5-week term',
    },
  ],
};

describe('AcademicBlockLimitsTab bulk delete', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(academicBlockService.getAdminConfig).mockResolvedValue(MOCK_CONFIG);
    vi.mocked(academicBlockService.deleteBlock).mockResolvedValue();
  });

  const renderTab = () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={qc}>
        <AcademicBlockLimitsTab />
      </QueryClientProvider>,
    );
  };

  it('shows bulk action bar when rows are selected and deletes selected blocks after confirmation', async () => {
    renderTab();

    expect(await screen.findByText('BLOCK_10W')).toBeInTheDocument();
    expect(screen.getByText('BLOCK_5W')).toBeInTheDocument();

    const selectAll = screen.getByRole('checkbox', { name: 'Select all' });
    await userEvent.click(selectAll);

    expect(await screen.findByText('2 rows selected')).toBeInTheDocument();
    const deleteSelectedBtn = screen.getByRole('button', { name: /Delete selected/i });
    await userEvent.click(deleteSelectedBtn);

    expect(await screen.findByText('Delete 2 study blocks?')).toBeInTheDocument();
    const confirmButtons = screen.getAllByRole('button', { name: /Delete selected/i });
    await userEvent.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => {
      expect(academicBlockService.deleteBlock).toHaveBeenCalledTimes(2);
      expect(academicBlockService.deleteBlock).toHaveBeenCalledWith('b1');
      expect(academicBlockService.deleteBlock).toHaveBeenCalledWith('b2');
    });
  });
});
