"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"

import { deleteVehicle } from "@/app/dashboard/vehicles/actions"

/** Solo se elimina un vehículo en mantenimiento (el API también lo exige). */
export const canDeleteVehicle = (status: string) => status === "maintenance"

export const DELETE_VEHICLE_HINT = "Ponlo en mantenimiento para eliminarlo."

type Props = {
  plate: string
  vehicleId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Se llama después de eliminarlo (p. ej. para salir de su página). */
  onDeleted?: () => void
}

export function DeleteVehicleDialog({
  plate,
  vehicleId,
  open,
  onOpenChange,
  onDeleted,
}: Props) {
  const router = useRouter()
  const [isPending, setIsPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  async function handleDelete() {
    setIsPending(true)
    setError(null)
    const result = await deleteVehicle(vehicleId)
    setIsPending(false)
    if (result.ok) {
      onOpenChange(false)
      if (result.message) toast.success(result.message)
      if (onDeleted) onDeleted()
      else router.refresh()
    } else {
      setError(result.error ?? "No se pudo eliminar el vehículo.")
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setError(null)
        onOpenChange(next)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Eliminar vehículo</DialogTitle>
          <DialogDescription>
            El vehículo con placa{" "}
            <span className="font-semibold text-foreground">{plate}</span>{" "}
            desaparecerá del panel y del catálogo. Si tuvo reservas, su
            historial y sus pagos se conservan.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Cancelar
          </DialogClose>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isPending}
          >
            {isPending && <Spinner data-icon="inline-start" />}
            {isPending ? "Eliminando…" : "Eliminar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
