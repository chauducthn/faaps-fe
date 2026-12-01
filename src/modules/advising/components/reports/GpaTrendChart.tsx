// src/modules/advising/components/reports/GpaTrendChart.tsx
// LineChart GPA theo hoc ky — Recharts, dung chung bo khung/tooltip voi trang Reports.
//
// Data: phan tu cua mang `semesters` do BE tra ve (da sap xep tang dan theo ngay bat dau).

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { SemesterGpaPoint } from '../../types/reports';

interface Props {
  semesters: SemesterGpaPoint[];
  className?: string;
}

/** Nhan cot X: dung `code` khi co, khong thi cat `name` cho gon. */
function shortLabel(point: SemesterGpaPoint): string {
  if (point.code) return point.code;
  const name = point.name ?? '';
  const parts = name.split(' ');
  return parts.length > 1 ? parts[parts.length - 1] : name;
}

export default function GpaTrendChart({ semesters, className = 'h-[300px] w-full' }: Props) {
  const data = semesters.map((s) => ({
    ...s,
    label: shortLabel(s),
  }));

  return (
    <div className={className}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="var(--line-soft)" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: 'var(--ink-subtle)', fontWeight: 600 }}
            tickLine={false}
            axisLine={{ stroke: 'var(--line)' }}
            interval="preserveStartEnd"
          />
          <YAxis
            domain={[0, 10]}
            ticks={[0, 2, 4, 6, 8, 10]}
            tick={{ fontSize: 11, fill: 'var(--ink-subtle)', fontWeight: 600 }}
            tickLine={false}
            axisLine={false}
            width={32}
          />
          <Tooltip
            cursor={{ stroke: 'var(--line)' }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const row = payload[0].payload as SemesterGpaPoint;
              return (
                <div className="rounded-lg border border-line bg-white px-3 py-2 shadow-lg">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
                    {row.name || row.code}
                  </p>
                  <p className="text-xs font-medium text-ink-secondary">
                    Avg GPA: <span className="font-semibold tabular-nums text-ink-primary">{row.avgGpa.toFixed(2)}</span>
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-ink-muted">
                    Range {row.minGpa.toFixed(2)} – {row.maxGpa.toFixed(2)} · {row.studentCount} students
                  </p>
                </div>
              );
            }}
          />
          <Line
            type="monotone"
            dataKey="avgGpa"
            name="Avg GPA"
            stroke="var(--brand)"
            strokeWidth={2.5}
            dot={{ r: 3, fill: 'var(--brand)', strokeWidth: 0 }}
            activeDot={{ r: 5, fill: 'var(--brand)', stroke: 'var(--surface-page)', strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
