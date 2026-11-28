// Hero banner and KPI cards for AdvisorAcademicLookup.

import { Link } from 'react-router';
import { BookOpen, GraduationCap, Stack as Layers, Books as LibraryBig } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { studentEyebrowClass } from '@/shared/components/learning/studentStyles';

interface AcademicLookupHeaderProps {
  curriculaCount: number;
  coursesCount: number;
  majorsCount: number;
  categoriesCount: number;
}

export function AcademicLookupHeader({
  curriculaCount,
  coursesCount,
  majorsCount,
  categoriesCount,
}: AcademicLookupHeaderProps) {
  const kpis = [
    {
      label: 'Curricula',
      sub: 'training programs',
      value: String(curriculaCount),
      icon: GraduationCap,
      iconBox: 'bg-ink-primary text-white',
      topBar: 'bg-ink-primary',
    },
    {
      label: 'Courses',
      sub: 'subjects in catalog',
      value: String(coursesCount),
      icon: BookOpen,
      iconBox: 'bg-brand text-white',
      topBar: 'bg-brand',
    },
    {
      label: 'Majors',
      sub: 'majors covered',
      value: String(majorsCount || '—'),
      icon: LibraryBig,
      iconBox: 'bg-surface-page text-ink-secondary ring-1 ring-inset ring-line',
      topBar: 'bg-line',
    },
    {
      label: 'Categories',
      sub: 'course groups',
      value: String(categoriesCount),
      icon: Layers,
      iconBox: 'bg-emerald-600 text-white',
      topBar: 'bg-emerald-600',
    },
  ];

  return (
    <>
      <div className="relative overflow-hidden rounded-lg bg-brand px-6 py-7 text-white sm:px-8 sm:py-8">
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2.5 text-[26px] font-semibold leading-tight tracking-tight text-white">
              <LibraryBig className="size-7" aria-hidden />
              Academic Search
            </h1>
            <p className="mt-2 max-w-xl text-sm font-medium leading-relaxed text-white/90">
              Tra cứu chương trình đào tạo và môn học để tư vấn chính xác — read-only, không chỉnh sửa.
            </p>
          </div>
          <Link
            to="/advisor"
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md bg-white px-5 text-sm font-semibold text-brand-ink transition-colors hover:bg-white/90"
          >
            Back to Overview
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        {kpis.map((s) => (
          <div
            key={s.label}
            aria-readonly="true"
            className="relative cursor-default overflow-hidden rounded-lg border border-line bg-white p-6 shadow-2xs"
          >
            <span aria-hidden className={cn('absolute inset-x-0 top-0 h-1', s.topBar)} />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className={studentEyebrowClass}>{s.label}</p>
                <p className="mt-2.5 text-[30px] font-semibold leading-none tabular-nums text-ink-primary">{s.value}</p>
                <p className="mt-2 text-sm font-medium text-ink-muted">{s.sub}</p>
              </div>
              <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-lg', s.iconBox)}>
                <s.icon className="size-5" aria-hidden />
              </span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
