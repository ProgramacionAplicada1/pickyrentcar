"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { Delete01Icon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import {
  DELETE_VEHICLE_HINT,
  DeleteVehicleDialog,
  canDeleteVehicle,
} from "@/components/vehicles/delete-vehicle-dialog"

type Props = {
  plate: string
  vehicleId: string
  status: string
  redirectTo?: string
}

export function DeleteVehicleButton({
  plate,
  vehicleId,
  status,
  redirectTo = "/dashboard/vehicles",
}: Props) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const allowed = canDeleteVehicle(status)

  return (
    <>
      <Button
        type="button"
        variant="destructive"
        size="lg"
        className="rounded-full"
        onClick={() => setOpen(true)}
        disabled={!allowed}
        aria-describedby={allowed ? undefined : "delete-vehicle-hint"}
      >
        <HugeiconsIcon icon={Delete01Icon} strokeWidth={1.75} />
        Eliminar
      </Button>
      {!allowed && (
        <p id="delete-vehicle-hint" className="basis-full text-right text-xs text-muted-foreground">
          {DELETE_VEHICLE_HINT}
        </p>
      )}
      <DeleteVehicleDialog
        plate={plate}
        vehicleId={vehicleId}
        open={open}
        onOpenChange={setOpen}
        onDeleted={() => router.push(redirectTo)}
      />
    </>
  )
}
