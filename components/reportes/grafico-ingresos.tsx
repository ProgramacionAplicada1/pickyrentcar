"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatCurrency } from "@/lib/utils/formatCurrency";

const chartConfig = {
  ingresos: {
    label: "Ingresos",
    // Color original del gráfico; en oscuro, el azul claro del tema.
    theme: { light: "#003366", dark: "var(--tone-blue)" },
  },
} satisfies ChartConfig;

type Props = {
  data: { mes: string; ingresos: number }[];
};

function compactCurrency(value: number) {
  if (value >= 1000) return `RD$${Math.round(value / 1000)}k`;
  return `RD$${value}`;
}

export function GraficoIngresos({ data }: Props) {
  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-72 w-full">
      <BarChart data={data} accessibilityLayer margin={{ left: 4, right: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="mes" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={56}
          tickFormatter={(value) => compactCurrency(Number(value))}
        />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              formatter={(value) => formatCurrency(Number(value))}
            />
          }
        />
        <Bar dataKey="ingresos" fill="var(--color-ingresos)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}
