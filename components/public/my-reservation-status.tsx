import { Badge } from "@/components/ui/badge"
import {
  RESERVATION_STATUS_LABELS,
  isReservationStatus,
} from "@/lib/vehicles/reservation-status"

const VARIANTS: Record<
  string,
  NonNullable<React.ComponentProps<typeof Badge>["variant"]>
> = {
  pendiente: "amber",
  pendiente_pago: "orange",
  confirmada: "teal",
  activa: "emerald",
  finalizada: "blue",
  cancelada: "red",
}

/**
 * Estado de la reserva para el cliente. `paymentInReview` muestra
 * "Pago en revisión" cuando está por pagar pero ya reportó un pago.
 */
export function MyReservationStatus({
  status,
  paymentInReview = false,
}: {
  status: string
  paymentInReview?: boolean
}) {
  const label =
    status === "pendiente_pago" && paymentInReview
      ? "Pago en revisión"
      : isReservationStatus(status)
        ? RESERVATION_STATUS_LABELS[status]
        : status

  return (
    <Badge
      variant={
        status === "pendiente_pago" && paymentInReview
          ? "violet"
          : (VARIANTS[status] ?? "outline")
      }
      className="w-fit"
    >
      {label}
    </Badge>
  )
}
