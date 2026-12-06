import { notFound } from "next/navigation"

import { PageContainer, PageHeader } from "@/components/page-header"
import { Card, CardContent } from "@/components/ui/card"
import { BackButton } from "@/components/ui/back-button"
import { VehicleForm } from "@/components/vehicles/vehicle-form"
import type { VehicleFormData } from "@/app/dashboard/vehicles/validations"
import { getVehicleById } from "@/services/vehicles"

export const metadata = {
  title: "Editar vehículo · PickyRentCar",
}

type Props = {
  params: Promise<{ id: string }>
}

export default async function EditVehiclePage({ params }: Props) {
  const { id } = await params
  const vehicle = await getVehicleById(id)
  if (!vehicle) notFound()

  const initialData: VehicleFormData = {
    nombre: vehicle.nombre,
    plate: vehicle.plate,
    brand: vehicle.brand,
    model: vehicle.model,
    year: vehicle.year,
    color: vehicle.color,
    seats: vehicle.seats ?? 5,
    status: (vehicle.status as VehicleFormData["status"]) ?? "available",
    transmission: vehicle.transmission,
    fuel_type: vehicle.fuel_type,
    category: vehicle.category,
    daily_price: Number(vehicle.daily_price),
    notes: vehicle.notes,
    image_urls: vehicle.image_urls,
  }

  return (
    <PageContainer>
      <BackButton
        fallbackHref={`/dashboard/vehicles/${vehicle.id}`}
        label="Volver"
        className="w-fit"
      />
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <PageHeader
          title="Editar vehículo"
          description={`Modifica los datos del vehículo ${vehicle.plate}.`}
        />
        <Card>
          <CardContent>
            <VehicleForm
              mode="edit"
              vehicleId={vehicle.id}
              initialData={initialData}
            />
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}