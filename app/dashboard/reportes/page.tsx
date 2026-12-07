import ReportesVista from "@/components/reportes/report-view"

export const metadata = { title: "Reportes · PickyRentCar" }

type Props = { searchParams: Promise<{ anio?: string }> }

export default async function ReportesPage({ searchParams }: Props) {
  const { anio } = await searchParams
  const year = Number(anio)
  return <ReportesVista year={Number.isInteger(year) ? year : undefined} />
}
