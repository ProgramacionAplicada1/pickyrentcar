import { revalidatePath } from "next/cache";

import { ApiError, api, apiOrNull } from "@/lib/api/server";
import {
  mapPago,
  mapReservationBase,
  mapVehicle,
  type ApiReservation,
} from "@/lib/api/types";
import { isReservationStatus } from "@/lib/vehicles/reservation-status";

// ============================================================================
// Types
// ============================================================================

export type ReservationRow = {
  id: string;
  numero: string;
  client_name: string;
  client_email: string | null;
  client_phone: string;
  start_date: string;
  end_date: string;
  days: number;
  daily_price: number;
  total_price: number;
  status: string;
  payment_due_at: string | null;
  notes: string | null;
  location: string | null;
  created_at: string;
  updated_at: string;
  vehicle: {
    id: string;
    brand: string;
    model: string;
    year: number;
    plate: string;
    image_urls: string[];
    nombre: string | null;
    status: string;
    category: string;
    transmission: string;
    fuel_type: string;
  };
};

export type ReservationStats = {
  total: number;
  /** Pagadas y vigentes: confirmadas + en curso. */
  activas: number;
  hoy: number;
  facturado: number;
};

export type ReservationMutationResult = {
  ok: boolean;
  error?: string;
};

const OVERLAP_ERROR =
  "Las fechas de esta reserva se cruzan con otra reserva confirmada o por pagar del mismo vehículo.";

// ============================================================================
// Helpers
// ============================================================================

function mapReservation(r: ApiReservation): ReservationRow {
  const v = mapVehicle(r.vehiculo);
  return {
    ...mapReservationBase(r),
    vehicle: {
      id: v.id,
      brand: v.brand,
      model: v.model,
      year: v.year,
      plate: v.plate,
      image_urls: v.image_urls,
      nombre: v.nombre,
      status: v.status,
      category: v.category,
      transmission: v.transmission,
      fuel_type: v.fuel_type,
    },
  };
}

/** Reservas del admin tal como vienen del API (con sus pagos). */
async function fetchOwnReservations(): Promise<ApiReservation[]> {
  return (await apiOrNull<ApiReservation[]>("/reservas")) ?? [];
}

function revalidateReservation(reservationId: string) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/reservas");
  revalidatePath(`/dashboard/reservas/${reservationId}`);
  revalidatePath("/dashboard/pagos");
}

// ============================================================================
// Queries (el API filtra por los vehículos del admin y vence las por pagar)
// ============================================================================

export async function listReservations(): Promise<ReservationRow[]> {
  return (await fetchOwnReservations()).map(mapReservation);
}

export async function getReservationById(
  id: string,
): Promise<ReservationRow | null> {
  const data = await apiOrNull<ApiReservation>(`/reservas/${encodeURIComponent(id)}`);
  return data ? mapReservation(data) : null;
}

export async function getReservationsByStatus() {
  const reservations = await listReservations();

  const estados = [
    "pendiente",
    "pendiente_pago",
    "confirmada",
    "activa",
    "finalizada",
    "cancelada",
  ];

  return estados.map((estado) => ({
    estado,
    cantidad: reservations.filter(
      (reservation) => reservation.status === estado,
    ).length,
  }));
}

export async function getReservationStats(): Promise<ReservationStats> {
  const raw = await fetchOwnReservations();
  const reservations = raw.map(mapReservation);
  const todayIso = new Date().toISOString().slice(0, 10);

  const total = reservations.length;
  const activas = reservations.filter(
    (r) => r.status === "confirmada" || r.status === "activa",
  ).length;
  const hoy = reservations.filter(
    (r) =>
      r.status !== "cancelada" &&
      r.start_date <= todayIso &&
      r.end_date >= todayIso,
  ).length;
  const facturado = raw
    .flatMap((r) => r.pagos ?? [])
    .filter((p) => p.estado === "completado")
    .reduce((acc, p) => acc + Number(p.monto), 0);

  return { total, activas, hoy, facturado };
}

/** IDs de reservas con al menos un pago completado. */
export async function getReservationsWithPaymentStatus(): Promise<Set<string>> {
  const raw = await fetchOwnReservations();
  return new Set(
    raw.filter((r) => r.pagos?.some((p) => p.estado === "completado")).map((r) => r.id),
  );
}

/** IDs de reservas con un pago reportado pendiente de revisión. */
export async function getReservationsWithPendingPayment(): Promise<Set<string>> {
  const raw = await fetchOwnReservations();
  return new Set(
    raw.filter((r) => r.pagos?.some((p) => p.estado === "pendiente")).map((r) => r.id),
  );
}

/** Pagos de una reserva del admin (el más reciente primero). */
export async function listReservationPayments(reservationId: string) {
  const data = await apiOrNull<ApiReservation>(`/reservas/${encodeURIComponent(reservationId)}`);
  return (data?.pagos ?? []).map((p) => mapPago(p, reservationId));
}

// ============================================================================
// Mutations
// ============================================================================

function mutationError(error: unknown, fallback: string): ReservationMutationResult {
  if (error instanceof ApiError) {
    if (error.status === 409 && error.message.includes("disponible")) {
      return { ok: false, error: OVERLAP_ERROR };
    }
    if (error.status < 500) return { ok: false, error: error.message };
  }
  return { ok: false, error: fallback };
}

/**
 * Avanza la reserva al siguiente estado manual:
 *   pendiente → pendiente_pago (aceptar: abre el plazo de 48 h)
 *   confirmada → activa (entregar el vehículo)
 *   activa → finalizada
 * pendiente_pago → confirmada solo ocurre al confirmar un pago.
 */
export async function advanceReservationStatus(
  reservationId: string,
): Promise<ReservationMutationResult> {
  const current = await getReservationById(reservationId);
  if (!current) return { ok: false, error: "La reserva no existe." };
  if (!isReservationStatus(current.status)) {
    return { ok: false, error: "Estado actual no reconocido." };
  }
  if (current.status === "pendiente_pago") {
    return {
      ok: false,
      error: "La reserva se confirma al aprobar el pago del cliente.",
    };
  }

  const paso = {
    pendiente: "aceptar",
    confirmada: "entregar",
    activa: "finalizar",
  }[current.status as "pendiente" | "confirmada" | "activa"];
  if (!paso) return { ok: false, error: "No hay siguiente estado disponible." };

  try {
    await api(`/reservas/${encodeURIComponent(reservationId)}/${paso}`, { method: "PUT" });
  } catch (error) {
    return mutationError(error, "No se pudo actualizar el estado de la reserva.");
  }

  revalidateReservation(reservationId);
  return { ok: true };
}

/** Cancela (pendiente, por pagar o confirmada); los pagos en revisión pasan a rechazados. */
export async function cancelReservation(
  reservationId: string,
): Promise<ReservationMutationResult> {
  try {
    await api(`/reservas/${encodeURIComponent(reservationId)}/cancelar`, { method: "PUT" });
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      return { ok: false, error: "Esta reserva ya no se puede cancelar." };
    }
    return mutationError(error, "No se pudo cancelar la reserva.");
  }

  revalidateReservation(reservationId);
  return { ok: true };
}
