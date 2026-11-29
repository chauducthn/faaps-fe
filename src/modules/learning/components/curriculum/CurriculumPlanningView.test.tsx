import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { TranscriptRow } from '../../../academic/services/studentAcademicService';
import type { EffectiveCurriculumCourse } from './curriculumBlockRules';
import type { BlockSection, PlannedCourseRow } from './curriculumBlockPlanner';
import { CurriculumBlockSection } from './CurriculumBlockSection';
import { CurriculumCourseCard } from './CurriculumCourseCard';

const course = (code: string, overrides: Partial<EffectiveCurriculumCourse> = {}): EffectiveCurriculumCourse =>
  ({
    courseId: code,
    code,
    name: `${code} name`,
    credits: 3,
    semesterNumber: 99,
    defaultSemesterNumber: 7,
    mandatory: true,
    groupName: null,
    placement: { semesterNumber: 99, blockCode: 'BLOCK_10W', planMode: 'DRAFT' },
    ...overrides,
  }) as EffectiveCurriculumCourse;

const row = (c: EffectiveCurriculumCourse): PlannedCourseRow => ({
  course: c,
  blockCode: 'BLOCK_10W',
  blockLabel: 'Block 10W',
  durationLabel: '10w',
  blockTone: 'main',
});

const failed = { id: 'r', courseCode: 'ECI101', courseName: 'x', credits: 3, semesterCode: 'SU2025', semesterName: 'SU2025', finalScore: 0, status: 'FAILED', attemptNumber: 1, creditsEarned: 0 } as TranscriptRow;

const card = (c: EffectiveCurriculumCourse, extra: Partial<Parameters<typeof CurriculumCourseCard>[0]> = {}) =>
  render(
    <CurriculumCourseCard
      item={row(c)}
      isSelected={false}
      isDragging={false}
      showSemester={false}
      onSelect={vi.fn()}
      onDragStart={vi.fn()}
      onDragEnd={vi.fn()}
      {...extra}
    />,
  );

describe('course cards on a term being planned', () => {
  it('drops "Not taken" and the Draft\'s own "From Sem 7"', () => {
    card(course('MIP201'), { planning: true, draftBaseSem: 7 });
    expect(screen.queryByText('Not taken')).not.toBeInTheDocument();
    expect(screen.queryByText('From Sem 7')).not.toBeInTheDocument();
  });

  it('keeps "From Sem 5" for a course from another semester', () => {
    card(course('ECI101', { defaultSemesterNumber: 5 }), { planning: true, draftBaseSem: 7 });
    expect(screen.getByText('From Sem 5')).toBeInTheDocument();
  });

  it('shows one failed badge with the count, not a second "Failed ×1" tag', () => {
    card(course('ECI101', { defaultSemesterNumber: 5 }), {
      planning: true,
      draftBaseSem: 7,
      row: failed,
      history: { failCount: 2, passCount: 0 } as never,
    });
    expect(screen.getByText('Failed ×2 · 0.0')).toBeInTheDocument();
    expect(screen.queryByText(/^Failed ×\d$/)).not.toBeInTheDocument();
  });

  it('still says "Not taken" outside planning', () => {
    card(course('MIP201'));
    expect(screen.getByText('Not taken')).toBeInTheDocument();
  });
});

describe('restyled course card', () => {
  it('keeps the code in line with the name and puts workload in the quiet meta line', () => {
    const { container } = card(
      course('SWD392', {
        groupName: 'SE_COM11',
        workload: { level: 'HEAVY', score: 80 } as EffectiveCurriculumCourse['workload'],
      }),
      { planning: true, draftBaseSem: 7 },
    );
    expect(screen.getByText('3 credits')).toBeInTheDocument();
    const heavy = screen.getByText('Heavy');
    expect(heavy.closest('li')).toHaveAttribute('title', 'Workload: Heavy (80/100)');
    expect(screen.getByText('SE_COM11').tagName).toBe('LI');
    // The drag handle overlays the edge instead of taking room before the code.
    const handle = container.querySelector('svg.absolute');
    expect(handle).not.toBeNull();
  });
});

describe('block header on a term being planned', () => {
  const sec = (rows: PlannedCourseRow[], maxSlots: number): BlockSection => ({
    id: 'b',
    blockCode: 'BLOCK_3W',
    blockType: 'REGULAR',
    title: 'Block 3W',
    subtitle: `${rows.length}/${maxSlots} courses`,
    maxSlots,
    maxCredits: 21,
    droppable: true,
    rows,
  });

  it('shows slots and credits, and Full, instead of a passed count', () => {
    const rows = [row(course('DCD301')), row(course('SWD392'))];
    render(
      <CurriculumBlockSection
        sec={sec(rows, 2)}
        visible={rows}
        statusFilter="ALL"
        isExpandedEmpty={false}
        isOver={false}
        draggingCourse={null}
        eligibility={null}
        transcriptByCode={new Map()}
        renderCard={(r) => <p key={r.course.code}>{r.course.code}</p>}
        onToggleEmpty={vi.fn()}
        onSetDragOver={vi.fn()}
        onDropToBlock={vi.fn()}
        planning
      />,
    );
    expect(screen.getByText('· 2/2 slots · 6 cr')).toBeInTheDocument();
    expect(screen.getByText('Full')).toBeInTheDocument();
    expect(screen.queryByText(/passed/)).not.toBeInTheDocument();
  });
});
