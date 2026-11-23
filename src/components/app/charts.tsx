import { ClientOnly } from "@tanstack/react-router";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import type { ReactNode } from "react";

const tooltipStyle = {
  contentStyle: { background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 12, color: "var(--color-popover-foreground)", fontSize: 12 },
  labelStyle: { color: "var(--color-muted-foreground)" },
  cursor: { fill: "color-mix(in oklab, var(--color-primary) 8%, transparent)" },
};
const axis = { stroke: "var(--color-muted-foreground)", fontSize: 11, tickLine: false, axisLine: false } as const;

function Frame({ children, height = 260 }: { children: ReactNode; height?: number }) {
  return (
    <ClientOnly fallback={<div style={{ height }} className="animate-pulse rounded-xl bg-muted" />}>
      <div style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">{children as React.ReactElement}</ResponsiveContainer>
      </div>
    </ClientOnly>
  );
}

export function TrendChart({ data }: { data: { month: string; reported: number; resolved: number }[] }) {
  return (
    <Frame>
      <AreaChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
        <defs>
          <linearGradient id="gRep" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--color-chart-1)" stopOpacity={0.5} /><stop offset="100%" stopColor="var(--color-chart-1)" stopOpacity={0} /></linearGradient>
          <linearGradient id="gRes" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--color-chart-3)" stopOpacity={0.5} /><stop offset="100%" stopColor="var(--color-chart-3)" stopOpacity={0} /></linearGradient>
        </defs>
        <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" {...axis} />
        <YAxis allowDecimals={false} {...axis} />
        <Tooltip {...tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Area type="monotone" dataKey="reported" name="Reported" stroke="var(--color-chart-1)" fill="url(#gRep)" strokeWidth={2} />
        <Area type="monotone" dataKey="resolved" name="Resolved" stroke="var(--color-chart-3)" fill="url(#gRes)" strokeWidth={2} />
      </AreaChart>
    </Frame>
  );
}

export function HBarChart({ data, color = "var(--color-chart-1)", height = 260, name = "Count" }: { data: { label: string; value: number }[]; color?: string; height?: number; name?: string }) {
  return (
    <Frame height={height}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
        <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" allowDecimals={false} {...axis} />
        <YAxis type="category" dataKey="label" width={130} {...axis} />
        <Tooltip {...tooltipStyle} />
        <Bar dataKey="value" name={name} fill={color} radius={[0, 6, 6, 0]} barSize={16} />
      </BarChart>
    </Frame>
  );
}

export function GroupedBarChart({ data, keys }: { data: Record<string, string | number>[]; keys: { key: string; name: string; color: string }[] }) {
  return (
    <Frame>
      <BarChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
        <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" {...axis} interval={0} tick={{ fontSize: 10 }} />
        <YAxis {...axis} />
        <Tooltip {...tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {keys.map((k) => <Bar key={k.key} dataKey={k.key} name={k.name} fill={k.color} radius={[6, 6, 0, 0]} />)}
      </BarChart>
    </Frame>
  );
}

export function DonutChart({ data, height = 220 }: { data: { name: string; value: number; color: string }[]; height?: number }) {
  return (
    <Frame height={height}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius="60%" outerRadius="90%" paddingAngle={2} stroke="none">
          {data.map((d) => <Cell key={d.name} fill={d.color} />)}
        </Pie>
        <Tooltip {...tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </Frame>
  );
}
