import { Card, CardContent } from "@/components/ui/card"
import { PageContainer, PageHeader } from "@/components/page-header"
import { BackButton } from "@/components/ui/back-button"
import { VehicleForm } from "@/components/vehicles/vehicle-form"

export const metadata = {
  title: "Crear vehículo · PickyRentCar",
}

export default function NewVehiclePage() {
  return (
    <PageContainer>
      <BackButton fallbackHref="/dashboard/vehicles" label="Volver" className="w-fit" />
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <PageHeader
          title="Crear vehículo"
          description="Registra un nuevo vehículo en tu flota."
        />
        <Card>
          <CardContent>
            <VehicleForm mode="create" />
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
