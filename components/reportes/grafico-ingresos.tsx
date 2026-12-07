"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatCurrency } from "@/lib/utils/formatCurrency";
import type { MonthIncome } from "@/services/reports";

const chartConfig = {
  ingresos: {
    label: "Ingresos",
    // Mismo azul que la navegación activa del panel.
    color: "var(--tone-sky)",
  },
} satisfies ChartConfig;

function compactCurrency(value: number) {
  if (value >= 1_000_000) return `RD$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1000) return `RD$${Math.round(value / 1000)}k`;
  return `RD$${value}`;
}

/** Ingresos por mes del año elegido. */
export function GraficoIngresos({ data }: { data: MonthIncome[] }) {
  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
      <BarChart data={data} accessibilityLayer margin={{ left: 0, right: 4, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="mes" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={60}
          tickFormatter={(value) => compactCurrency(Number(value))}
        />
        <ChartTooltip
          cursor={{ fill: "var(--muted)", opacity: 0.6 }}
          content={
            <ChartTooltipContent formatter={(value) => formatCurrency(Number(value))} />
          }
        />
        <Bar dataKey="ingresos" fill="var(--color-ingresos)" radius={[4, 4, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ChartContainer>
  );
}
