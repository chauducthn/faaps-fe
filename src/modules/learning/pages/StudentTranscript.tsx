// Student / Academic Transcript: viewport-locked KPIs, toggleable Course Records / Semester Summary, and Excel import.

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarBlank, FileText } from '@phosphor-icons/react';
import { studentAcademicService, type TranscriptRow } from '../../academic/services/studentAcademicService';
import { buildTranscriptMap } from '../components/curriculum/curriculumCourseHelpers';
import { ProgressSummary } from '../components/ProgressSummary';
import { SemesterSummary } from '../components/SemesterSummary';
import { TranscriptImport } from '../components/TranscriptImport';
import { TranscriptRecords } from '../components/TranscriptRecords';
import { useMyCurriculumCourses } from '../hooks/queries/useStudentQueries';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { studentPrimaryButtonClass, studentTabClass, studentTabListClass } from '@/shared/components/learning/studentStyles';

type TableTab = 'records' | 'semesters';

export default function StudentTranscript() {
  const [tableTab, setTableTab] = useState<TableTab>('records');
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
    <div className="flex w-full flex-col gap-4 lg:h-[calc(100vh-116px)] lg:overflow-hidden">
      <div className="shrink-0">
        {progress.isError ? (
          <InlineAlert tone="error" title="Unable to load your academic progress" role="alert">
            <span className="flex flex-wrap items-center gap-2">
              Your academic progress could not be loaded.
              <button type="button" onClick={() => progress.refetch()} className={studentPrimaryButtonClass}>
                Try again
              </button>
            </span>
          </InlineAlert>
        ) : (
          <ProgressSummary progress={progress.data} isLoading={progress.isLoading} />
        )}
      </div>

      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-12">
        <div className="flex min-h-0 flex-col lg:col-span-8 lg:h-full">
          {tableTab === 'records' ? (
            <TranscriptRecords
              rows={combinedRows}
              isLoading={transcript.isLoading}
              isError={transcript.isError}
              onRetry={() => transcript.refetch()}
              viewToggle={tableToggle}
            />
          ) : (
            <SemesterSummary semesters={progress.data?.semesters ?? []} viewToggle={tableToggle} />
          )}
        </div>

        <div className="min-h-0 lg:col-span-4 lg:h-full">
          <div className="flex h-full min-h-0 flex-col overflow-y-auto pr-0.5">
            <TranscriptImport compact />
          </div>
        </div>
      </div>
    </div>
  );
}
