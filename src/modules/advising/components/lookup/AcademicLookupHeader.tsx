// Header and KPI cards for AdvisorAcademicLookup.
//
// The hero banner is replaced by the shared advisor page header, and the KPI cards use the
// shared admin stat tile so the metric row reads like every other page in the product.

import { BookOpen, GraduationCap, Stack as Layers, Books as LibraryBig } from '@phosphor-icons/react';
import { AdminStatTile, type AdminStatTone } from '@/modules/management/components/AdminStatTile';
import { AdvisorPageHeader } from '../workspace/AdvisorPageHeader';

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
  const kpis: {
    label: string;
    sub: string;
    value: string;
    icon: typeof BookOpen;
    tone: AdminStatTone;
  }[] = [
    {
      label: 'Curricula',
      sub: 'training programs',
      value: String(curriculaCount),
      icon: GraduationCap,
      tone: 'neutral',
    },
    {
      label: 'Courses',
      sub: 'subjects in catalog',
      value: String(coursesCount),
      icon: BookOpen,
      tone: 'brand',
    },
    {
      label: 'Majors',
      sub: 'majors covered',
      value: String(majorsCount || '—'),
      icon: LibraryBig,
      tone: 'neutral',
    },
    {
      label: 'Categories',
      sub: 'course groups',
      value: String(categoriesCount),
      icon: Layers,
      tone: 'success',
    },
  ];

  return (
    <div className="space-y-4">
      <AdvisorPageHeader
        eyebrow="Advising · Academic"
        title="Academic Search"
        description="Look up curricula and courses to advise accurately — read-only, no edits."
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {kpis.map((s) => (
          <AdminStatTile
            key={s.label}
            icon={<s.icon aria-hidden />}
            label={s.label}
            value={s.value}
            meta={s.sub}
            tone={s.tone}
          />
        ))}
      </div>
    </div>
  );
}
