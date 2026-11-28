// Academic Transcript on the student Home: Course Records / Semester Summary, filling the height it is given.

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarBlank, FileText } from '@phosphor-icons/react';
import { studentAcademicService, type TranscriptRow } from '../../academic/services/studentAcademicService';
import { buildTranscriptMap } from '../components/curriculum/curriculumCourseHelpers';
import { SemesterSummary } from './SemesterSummary';
import { TranscriptRecords } from './TranscriptRecords';
import { useMyCurriculumCourses } from '../hooks/queries/useStudentQueries';
import { cn } from '@/shared/lib/utils';
import { studentTabClass, studentTabListClass } from '@/shared/components/learning/studentStyles';

type TableTab = 'records' | 'semesters';

export function StudentTranscriptSection({ className }: { className?: string }) {
  const [tableTab, setTableTab] = useState<TableTab>('semesters');
  const transcript = useQuery({ queryKey: ['student', 'transcript'], queryFn: studentAcademicService.transcript });
  const progress = useQuery({ queryKey: ['student', 'progress'], queryFn: studentAcademicService.progress });
  const curriculumCourses = useMyCurriculumCourses();
  const equivalents = useQuery({
    queryKey: ['student', 'curriculum-equivalents'],
    queryFn: studentAcademicService.curriculumEquivalents,
    staleTime: 5 * 60_000,
    retry: false,
  });

  const combinedRows = useMemo<TranscriptRow[] | undefined>(() => {
    if (!transcript.data && !curriculumCourses.data) return undefined;
    const base = transcript.data ?? [];
    const matched = buildTranscriptMap(base, equivalents.data);
    const notTaken: TranscriptRow[] = (curriculumCourses.data ?? [])
      .filter((c) => !matched.has(c.code.trim().toUpperCase()))
      .map((c) => ({
        id: `not-taken-${c.courseId}-${c.code}`,
        courseCode: c.code,
        courseName: c.name,
        credits: c.credits,
        semesterCode: c.semesterNumber > 0 ? `Sem ${c.semesterNumber}` : 'Prep',
        semesterName: c.semesterNumber > 0 ? `Sem ${c.semesterNumber}` : 'Prep',
        finalScore: null,
        status: 'NOT_TAKEN',
        attemptNumber: 0,
        creditsEarned: 0,
      }));
    return [...base, ...notTaken];
  }, [transcript.data, curriculumCourses.data, equivalents.data]);

  const tableToggle = (
    <div role="tablist" aria-label="Transcript table view" className={studentTabListClass}>
      <button
        type="button"
        role="tab"
        aria-selected={tableTab === 'records'}
        onClick={() => setTableTab('records')}
        className={studentTabClass(tableTab === 'records')}
      >
        <FileText className="size-4" aria-hidden />
        Course Records
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={tableTab === 'semesters'}
        onClick={() => setTableTab('semesters')}
        className={studentTabClass(tableTab === 'semesters')}
      >
        <CalendarBlank className="size-4" aria-hidden />
        Semester Summary
      </button>
    </div>
  );

  return (
    <section
      aria-label="Academic Transcript"
      className={cn('flex min-h-0 flex-col', className)}
    >
      {tableTab === 'records' ? (
        <TranscriptRecords
          rows={combinedRows}
          isLoading={transcript.isLoading}
          isError={transcript.isError}
          onRetry={() => transcript.refetch()}
          viewToggle={tableToggle}
        />
      ) : (
        <SemesterSummary semesters={progress.data?.semesters ?? []} records={transcript.data} viewToggle={tableToggle} />
      )}
    </section>
  );
}
