// Advising sessions per semester, stacked by format (online / offline / email). Used by the advisor and admin
// reports (Flow 5).

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { SemesterActivity } from '../../types/reports';

const SERIES = [
  { key: 'online', label: 'Online', color: 'var(--brand)' },
  { key: 'offline', label: 'Offline', color: 'var(--ink-secondary)' },
  { key: 'email', label: 'Email', color: 'var(--ink-subtle)' },
] as const;

export function SemesterActivityChart({ data, height = 260 }: { data: SemesterActivity[]; height?: number }) {
  const rows = data.map((d) => ({
    label: d.semesterCode,
    name: d.semesterName,
    online: d.sessions.online,
    offline: d.sessions.offline,
    email: d.sessions.email,
    completed: d.sessions.completed,
    noShow: d.sessions.noShow,
    students: d.studentsAdvised,
    flagged: d.flaggedStudents,
  }));

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="var(--line-soft)" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: 'var(--ink-subtle)', fontWeight: 600 }}
            tickLine={false}
            axisLine={{ stroke: 'var(--line)' }}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: 'var(--ink-subtle)', fontWeight: 600 }}
            tickLine={false}
            axisLine={false}
            width={28}
          />
          <Tooltip
            cursor={{ fill: 'var(--surface-hover)' }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const row = payload[0].payload as (typeof rows)[number];
              return (
                <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-lg">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">{row.name}</p>
                  {SERIES.map((s) => (
                    <p key={s.key} className="flex items-center gap-1.5 text-ink-secondary">
                      <span className="size-2 rounded-sm" style={{ background: s.color }} aria-hidden />
                      {s.label}: <span className="font-semibold tabular-nums text-ink-primary">{row[s.key]}</span>
                    </p>
                  ))}
                  <p className="mt-1 text-ink-muted">
                    {row.completed} completed · {row.noShow} no-show · {row.students} students advised
                    {row.flagged ? ` · ${row.flagged} flagged` : ''}
                  </p>
                </div>
              );
            }}
          />
          <Legend
            iconType="square"
            iconSize={8}
            wrapperStyle={{ fontSize: 11, color: 'var(--ink-muted)' }}
            formatter={(value) => <span className="text-ink-muted">{value}</span>}
          />
          {SERIES.map((s, i) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.label}
              stackId="sessions"
              fill={s.color}
              radius={i === SERIES.length - 1 ? [3, 3, 0, 0] : 0}
              maxBarSize={40}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
