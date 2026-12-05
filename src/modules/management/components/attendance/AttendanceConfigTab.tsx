import { useMemo, useState } from 'react';
import { ArrowCounterClockwise as RotateCcw, MagnifyingGlass as Search, SlidersHorizontal, X } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { apiErrorMessage } from '../../../../shared/lib/apiError';
import { useCoursesQuery } from '../../../academic/hooks/queries/useCoursesQuery';
import { useAttendanceConfigMutations, useAttendanceDefaultRule, useAttendanceOverrides } from '../../hooks/queries/useAttendance';
import { Pagination } from '../Pagination';
import { ConfirmDialog } from '../ConfirmDialog';
import { CourseRuleModal } from './CourseRuleModal';
import { CourseConditionsTable, type CourseAttendanceRow } from './CourseConditionsTable';
import { DefaultRuleCard } from './DefaultRuleCard';

const PAGE_SIZE = 10;

/** Default attendance condition plus the courses that override it. */
export function AttendanceConfigTab() {
  const defaultRule = useAttendanceDefaultRule();
  const overrides = useAttendanceOverrides();
  const { saveOverride, removeOverride, bulkSave, bulkRemove } = useAttendanceConfigMutations();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkEditing, setBulkEditing] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [search, setSearch] = useState('');
  const [customOnly, setCustomOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<CourseAttendanceRow | null>(null);

  const courses = useCoursesQuery({ search: search || undefined, page, size: PAGE_SIZE, sort: 'code,asc' });
  const byCourse = useMemo(() => new Map((overrides.data ?? []).map((o) => [o.courseId, o])), [overrides.data]);

  const rows: CourseAttendanceRow[] = useMemo(() => {
    const base = defaultRule.data;
    if (!base) return [];
    if (customOnly) {
      const q = search.trim().toLowerCase();
      return (overrides.data ?? [])
        .filter((o) => !q || o.courseCode.toLowerCase().includes(q) || o.courseName.toLowerCase().includes(q))
        .sort((a, b) => a.courseCode.localeCompare(b.courseCode))
        .map((o) => ({ id: o.courseId, code: o.courseCode, name: o.courseName, rule: o, custom: true }));
    }
    return (courses.data?.items ?? []).map((c) => {
      const own = byCourse.get(c.id);
      return { id: c.id, code: c.code, name: c.name, rule: own ?? base, custom: !!own };
    });
  }, [customOnly, courses.data, overrides.data, byCourse, defaultRule.data, search]);

  const total = customOnly ? rows.length : (courses.data?.totalItems ?? 0);
  const visible = customOnly ? rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE) : rows;
  const loading = defaultRule.isLoading || overrides.isLoading || (!customOnly && courses.isLoading);

  // Selection lives on the visible page: ids no longer listed (other page, filter) drop out.
  const picked = visible.filter((row) => selectedIds.has(row.id));
  const pickedCustom = picked.filter((row) => row.custom);
  const pickedSet = new Set(picked.map((row) => row.id));
  const countOf = (n: number) => `${n} course${n === 1 ? '' : 's'}`;

  const reportBulk = (res: { ok: number; failed: number }, done: string) => {
    if (res.ok > 0) toast.success(`${done} ${countOf(res.ok)}.`);
    if (res.failed > 0) toast.error(`${countOf(res.failed)} could not be updated.`);
  };

  const reset = async (row: CourseAttendanceRow) => {
    try {
      await removeOverride.mutateAsync(row.id);
      toast.success(`${row.code} now uses the default condition.`);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  return (
    <section
      aria-label="Attendance configuration"
      className="admin-fill overflow-hidden rounded-lg border border-line/80 bg-white shadow-2xs"
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-line-soft px-4 py-2.5">
        <DefaultRuleCard rule={defaultRule.data} />

        <div className="flex w-full flex-wrap items-center gap-2 xl:w-auto xl:flex-nowrap">
          <div className="relative min-w-0 flex-1 sm:w-60 sm:flex-initial">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden
            />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search by course code or name..."
              aria-label="Search courses"
              className={
                'h-9 w-full rounded-md border border-line bg-white pl-9 pr-7 text-[13px] text-ink-primary ' +
                'placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15'
              }
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPage(0);
                }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-subtle hover:text-ink-muted"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
          <label
            className={
              'inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-md border border-line ' +
              'bg-white px-3 text-[13px] font-medium text-ink-secondary hover:border-ink-subtle/50'
            }
          >
            <input
              type="checkbox"
              checked={customOnly}
              onChange={(e) => {
                setCustomOnly(e.target.checked);
                setPage(0);
              }}
              className="size-4 accent-brand"
            />
            Custom only
          </label>
          <button
            type="button"
            disabled={!search && !customOnly}
            onClick={() => {
              setSearch('');
              setCustomOnly(false);
              setPage(0);
            }}
            className={
              'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-line bg-white px-3 ' +
              'text-[13px] font-medium text-ink-muted transition-colors hover:border-brand hover:text-brand-ink ' +
              'disabled:cursor-default disabled:opacity-40 disabled:hover:border-line disabled:hover:text-ink-muted'
            }
          >
            <RotateCcw className="size-3.5" /> Reset
          </button>
        </div>
      </div>

      {picked.length > 0 && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line-soft bg-brand-soft/30 px-4 py-2">
          <span className="text-xs font-semibold text-brand-ink">{countOf(picked.length)} selected</span>
          <button
            type="button"
            onClick={() => setSelectedIds(new Set())}
            className="h-7 rounded-md px-2 text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary"
          >
            Clear
          </button>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBulkEditing(true)}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-xs font-semibold text-ink-primary transition-colors hover:bg-surface-hover"
            >
              <SlidersHorizontal className="size-3.5" aria-hidden /> Set condition
            </button>
            <button
              type="button"
              disabled={pickedCustom.length === 0 || bulkRemove.isPending}
              onClick={() => setConfirmingReset(true)}
              title={pickedCustom.length === 0 ? 'None of the selected courses has its own condition' : undefined}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-hover disabled:opacity-50"
            >
              <RotateCcw className="size-3.5" aria-hidden /> Use default
            </button>
          </div>
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col">
        <CourseConditionsTable
          rows={visible}
          loading={loading}
          isError={courses.isError}
          customOnly={customOnly}
          isRemoving={removeOverride.isPending}
          onRetry={() => courses.refetch()}
          onEdit={setEditing}
          onReset={reset}
          selection={{
            selectedIds: pickedSet,
            allSelected: visible.length > 0 && picked.length === visible.length,
            someSelected: picked.length > 0 && picked.length < visible.length,
            onToggleAll: (checked) => setSelectedIds(checked ? new Set(visible.map((row) => row.id)) : new Set()),
            onToggleOne: (id, checked) =>
              setSelectedIds((prev) => {
                const next = new Set(prev);
                if (checked) next.add(id);
                else next.delete(id);
                return next;
              }),
            label: (row) => `course ${row.code}`,
          }}
        />
      </div>

      <Pagination page={page} pageSize={PAGE_SIZE} total={total} noun="courses" onChange={setPage} />

      {editing && (
        <CourseRuleModal
          key={editing.id}
          course={editing}
          rule={editing.rule}
          saving={saveOverride.isPending}
          onClose={() => setEditing(null)}
          onSave={async (rule) => {
            await saveOverride.mutateAsync({ courseId: editing.id, rule });
            toast.success(`Attendance condition saved for ${editing.code}.`);
            setEditing(null);
          }}
        />
      )}
      {bulkEditing && (
        <CourseRuleModal
          key="bulk"
          course={{ id: 'bulk', code: countOf(picked.length), name: 'The condition below is applied to every selected course.' }}
          rule={defaultRule.data ?? picked[0].rule}
          saving={bulkSave.isPending}
          onClose={() => setBulkEditing(false)}
          onSave={async (rule) => {
            const res = await bulkSave.mutateAsync({ courseIds: picked.map((row) => row.id), rule });
            reportBulk(res, 'Attendance condition saved for');
            setBulkEditing(false);
            setSelectedIds(new Set());
          }}
        />
      )}

      <ConfirmDialog
        open={confirmingReset}
        title="Use the default condition?"
        message={`${countOf(pickedCustom.length)} will go back to the default attendance condition.`}
        confirmLabel="Use default"
        isLoading={bulkRemove.isPending}
        targetHeading="Courses"
        targetLabel={countOf(pickedCustom.length)}
        note="Existing student attendance records are kept."
        onCancel={() => {
          if (!bulkRemove.isPending) setConfirmingReset(false);
        }}
        onConfirm={async () => {
          const res = await bulkRemove.mutateAsync(pickedCustom.map((row) => row.id));
          reportBulk(res, 'Default condition restored for');
          setConfirmingReset(false);
          setSelectedIds(new Set());
        }}
      />
    </section>
  );
}
