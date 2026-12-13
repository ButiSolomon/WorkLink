import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function TownChart({ data }: { data: { town: string; jobs: number }[] }) {
  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis dataKey="town" tick={{ fill: "var(--c-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} width={28} tick={{ fill: "var(--c-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: "var(--c-teal-soft)" }}
            contentStyle={{ background: "var(--c-card)", border: "1px solid var(--c-line)", borderRadius: 12, color: "var(--c-fg)" }}
          />
          <Bar dataKey="jobs" fill="var(--c-teal)" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
