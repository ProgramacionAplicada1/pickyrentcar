import Link from "next/link"
import { PageContainer, PageHeader } from "@/components/page-header"
import { HugeiconsIcon } from "@hugeicons/react"
import { Add01Icon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import { EmptyVehicles } from "@/components/vehicles/empty-vehicles"
import { VehiclesView } from "@/components/vehicles/vehicles-view"
import { ViewToggle, type VehicleView } from "@/components/vehicles/view-toggle"
import { listVehicles } from "@/services/vehicles"

export const metadata = {
  title: "Vehículos · PickyRentCar",
}

type Props = {
  searchParams: Promise<{ view?: string }>
}

export default async function VehiclesPage({ searchParams }: Props) {
  const { view } = await searchParams
  const currentView: VehicleView = view === "table" ? "table" : "grid"

  const vehicles = await listVehicles()
  const isEmpty = vehicles.length === 0

  return (
    <PageContainer>
      <PageHeader
        title="Vehículos"
        description={`Administra tu flota · ${vehicles.length} ${
          vehicles.length === 1 ? "vehículo registrado" : "vehículos registrados"
        }`}
        actions={
          <>
            <ViewToggle current={currentView} />
            <Button nativeButton={false} render={<Link href="/dashboard/vehicles/new" />}>
              <HugeiconsIcon icon={Add01Icon} strokeWidth={2} data-icon="inline-start" />
              Crear vehículo
            </Button>
          </>
        }
      />

      {isEmpty ? (
        <EmptyVehicles />
      ) : (
        <VehiclesView view={currentView} vehicles={vehicles} />
      )}
    </PageContainer>
  )
}