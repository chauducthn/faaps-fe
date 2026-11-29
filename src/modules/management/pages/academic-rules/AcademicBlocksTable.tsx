// Block & Study Limits: the study blocks, in the standard admin DataTable (same look as Academic Rules / AI Config).
import { useMemo, type ReactNode } from 'react';
import { DataTable, type DataTableColumnDef } from '@/shared/components/common/DataTable';
import { RowActionMenu } from '../../components/RowActionMenu';
import { StatusBadge } from '../../components/StatusBadge';
import type { AcademicBlockItem } from '../../services/academic-block.service';

const TYPE_BADGE: Record<string, string> = {
  PREP: 'bg-line-soft text-ink-secondary ring-line',
  MAIN: 'bg-brand-soft text-brand-ink ring-brand/30',
  FAST: 'bg-line-soft text-ink-secondary ring-line',
  INTENSIVE: 'bg-amber-50 text-amber-800 ring-amber-200',
};

const NUM_CELL = 'font-mono text-[13px] font-semibold tabular-nums text-ink-primary';

interface Props {
  blocks: AcademicBlockItem[];
  isLoading: boolean;
  isDeleting: boolean;
  onEdit: (block: AcademicBlockItem) => void;
  onDelete: (block: AcademicBlockItem) => void;
  bulkActions?: (selectedRows: AcademicBlockItem[]) => ReactNode;
}

export function AcademicBlocksTable({ blocks, isLoading, isDeleting, onEdit, onDelete, bulkActions }: Props) {
  const columns = useMemo<DataTableColumnDef<AcademicBlockItem>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => onEdit(row.original)}
            title={`Edit ${row.original.code}`}
            className="font-mono text-[13px] font-semibold text-ink-primary transition-colors hover:text-brand-ink hover:underline"
          >
            {row.original.code}
          </button>
        ),
      },
      {
        accessorKey: 'name',
        header: 'Block name',
        cell: ({ row }) => (
          <div className="min-w-0 max-w-[340px]">
            <p className="truncate font-semibold text-ink-primary">{row.original.name}</p>
            {row.original.description && (
              <p className="truncate text-[11px] text-ink-muted" title={row.original.description}>
                {row.original.description}
              </p>
            )}
          </div>
        ),
      },
      {
        accessorKey: 'blockType',
        header: 'Type',
        cell: ({ row }) => (
          <span
            className={`inline-flex rounded-sm px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
              TYPE_BADGE[row.original.blockType] ?? TYPE_BADGE.PREP
            }`}
          >
            {row.original.blockType}
          </span>
        ),
      },
      {
        accessorKey: 'durationWeeks',
        header: 'Duration',
        meta: { align: 'center' },
        cell: ({ row }) => <span className={NUM_CELL}>{row.original.durationWeeks}w</span>,
      },
      {
        accessorKey: 'maxCourses',
        header: 'Max courses',
        meta: { align: 'center' },
        cell: ({ row }) => <span className={NUM_CELL}>{row.original.maxCourses}</span>,
      },
      {
        accessorKey: 'maxCredits',
        header: 'Max credits',
        meta: { align: 'center' },
        cell: ({ row }) => <span className={NUM_CELL}>{row.original.maxCredits} cr</span>,
      },
      {
        accessorKey: 'active',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.active ? 'ACTIVE' : 'INACTIVE'} />,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        meta: { align: 'right' },
        cell: ({ row }) => (
          <div className="flex justify-end">
            <RowActionMenu
              label={`Actions for ${row.original.code}`}
              actions={[
                { label: 'Edit block', onSelect: () => onEdit(row.original) },
                {
                  label: 'Delete block',
                  danger: true,
                  disabled: isDeleting,
                  onSelect: () => onDelete(row.original),
                },
              ]}
            />
          </div>
        ),
      },
    ],
    [isDeleting, onEdit, onDelete],
  );

  return (
    <DataTable
      className="h-full"
      columns={columns}
      data={blocks}
      searchKey="name"
      showSearch={false}
      bulkActions={bulkActions}
      showPageSizeSelect={false}
      getRowId={(row) => row.id}
      isLoading={isLoading}
      emptyText="No study blocks yet. Use Add block to configure block durations and limits."
    />
  );
}
