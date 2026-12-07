"use client";

import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

const chartConfig = {
  reservas: {
    label: "Reservas",
    // Color original del gráfico; en oscuro, el azul claro del tema.
    theme: { light: "#2563eb", dark: "var(--tone-blue)" },
  },
} satisfies ChartConfig;

type Props = {
  data: { nombre: string; reservas: number }[];
};

export function VehiculosMasRentados({ data }: Props) {
  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-72 w-full">
      <BarChart data={data} layout="vertical" accessibilityLayer margin={{ right: 32 }}>
        <CartesianGrid horizontal={false} />
        <XAxis type="number" dataKey="reservas" hide allowDecimals={false} />
        <YAxis
          type="category"
          dataKey="nombre"
          width={120}
          tickLine={false}
          axisLine={false}
        />
        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
        <Bar dataKey="reservas" fill="var(--color-reservas)" radius={[0, 4, 4, 0]}>
          <LabelList dataKey="reservas" position="right" className="fill-foreground" fontSize={12} />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
