import { redirect } from "next/navigation";

import { ApiError, api, apiOrNull } from "@/lib/api/server";
import { mapVehicle, type ApiReservation, type ApiVehicle } from "@/lib/api/types";

// ============================================================================
// Types
// ============================================================================

export type PublicVehicleListItem = {
  id: string;
  nombre: string | null;
  plate: string;
  brand: string;
  model: string;
  year: number;
  seats: number | null;
  status: string;
  transmission: string;
  fuel_type: string;
  category: string;
  daily_price: number;
  image_urls: string[];
  /** Empresa dueña del vehículo (null si el admin no la configuró). */
  empresa: string | null;
};

export type PublicVehicleDetail = PublicVehicleListItem & {
  color: string | null;
};

export type ReservedRange = {
  from: string;
  to: string;
};

export type PublicReservationFieldErrors = Partial<
  Record<
    | "vehicle_id"
    | "start_date"
    | "end_date"
    | "daily_price"
    | "client_name"
    | "client_email"
    | "client_phone"
    | "notes",
    string
  >
>;

export type PublicReservationResult =
  | { ok: true; numero: string }
  | {
      ok: false;
      error: string;
      fieldErrors?: PublicReservationFieldErrors;
    };

function toPublicVehicle(v: ApiVehicle): PublicVehicleDetail {
  const m = mapVehicle(v);
  return {
    id: m.id,
    nombre: m.nombre,
    plate: m.plate,
    brand: m.brand,
    model: m.model,
    year: m.year,
    seats: m.seats,
    status: m.status,
    transmission: m.transmission,
    fuel_type: m.fuel_type,
    category: m.category,
    daily_price: m.daily_price,
    image_urls: m.image_urls,
    empresa: m.empresa,
    color: m.color,
  };
}

// ============================================================================
// Queries (catálogo público del API: sin sesión también responde)
// ============================================================================

export async function listPublicVehicles(): Promise<PublicVehicleListItem[]> {
  const data = await apiOrNull<ApiVehicle[]>("/catalogo/vehiculos");
  return (data ?? []).map(toPublicVehicle);
}

/** Deja solo los vehículos libres en el rango (el API excluye los que se cruzan). */
export async function filterPublicVehiclesByAvailability(
  vehicles: PublicVehicleListItem[],
  from: string,
  to: string,
): Promise<PublicVehicleListItem[]> {
  if (!from || !to || to < from) return vehicles;

  const params = new URLSearchParams({ fechaInicio: from, fechaFin: to });
  const available = await apiOrNull<ApiVehicle[]>(`/catalogo/vehiculos?${params}`);
  // Si la consulta falla no ocultamos nada: la ficha vuelve a validar al reservar.
  if (!available) return vehicles;

  const ids = new Set(available.map((v) => v.id));
  return vehicles.filter((vehicle) => ids.has(vehicle.id));
}

export async function getPublicVehicleById(
  id: string,
): Promise<PublicVehicleDetail | null> {
  const data = await apiOrNull<ApiVehicle>(`/catalogo/vehiculos/${encodeURIComponent(id)}`);
  return data ? toPublicVehicle(data) : null;
}

export async function getVehicleReservedRanges(
  vehicleId: string,
): Promise<ReservedRange[]> {
  const data = await apiOrNull<{ fechaInicio: string; fechaFin: string }[]>(
    `/catalogo/vehiculos/${encodeURIComponent(vehicleId)}/reservas`,
  );
  return (data ?? []).map((r) => ({ from: r.fechaInicio, to: r.fechaFin }));
}

// ============================================================================
// Mutations
// ============================================================================

/**
 * Crea la reserva del cliente con sesión. El API toma nombre y correo de la
 * cuenta, calcula días y total, y comprueba que las fechas sigan libres.
 */
export async function createPublicReservation(
  formData: FormData,
): Promise<PublicReservationResult> {
  const vehicleId = String(formData.get("vehicle_id") ?? "").trim();
  const startDate = String(formData.get("start_date") ?? "").trim();
  const endDate = String(formData.get("end_date") ?? "").trim();
  const clientPhone = String(formData.get("client_phone") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  const fieldErrors: PublicReservationFieldErrors = {};
  if (!vehicleId) fieldErrors.vehicle_id = "Falta el vehículo.";
  if (!startDate) fieldErrors.start_date = "Selecciona una fecha de inicio.";
  if (!endDate) fieldErrors.end_date = "Selecciona una fecha de fin.";
  if (!clientPhone) fieldErrors.client_phone = "Tu teléfono es obligatorio.";
  else if (clientPhone.length > 25) fieldErrors.client_phone = "Teléfono demasiado largo.";

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: "Revisa los campos resaltados.", fieldErrors };
  }
  if (endDate <= startDate) {
    return {
      ok: false,
      error: "La fecha de fin debe ser posterior a la fecha de inicio.",
      fieldErrors: { end_date: "Debe ser posterior a la fecha de inicio." },
    };
  }
  const today = new Date().toLocaleDateString("en-CA");
  if (startDate < today) {
    return {
      ok: false,
      error: "La fecha de inicio no puede ser en el pasado.",
      fieldErrors: { start_date: "Debe ser hoy o posterior." },
    };
  }

  let numero: string;
  try {
    // El teléfono de contacto se guarda en la cuenta (la reserva lo copia de ahí).
    const perfil = await api<{ usuario: { telefono: string | null } }>("/perfil");
    if (perfil.usuario.telefono !== clientPhone) {
      await api("/perfil", { method: "PUT", body: { telefono: clientPhone } });
    }

    const reserva = await api<ApiReservation>("/reservas", {
      method: "POST",
      body: {
        vehiculoId: vehicleId,
        fechaInicio: startDate,
        fechaFin: endDate,
        notas: notes || undefined,
      },
    });
    numero = reserva.numero;
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) {
        return { ok: false, error: "Tu sesión expiró. Inicia sesión de nuevo para reservar." };
      }
      if (error.status === 403) {
        return { ok: false, error: "Solo las cuentas de cliente pueden reservar." };
      }
      if (error.status === 409) {
        return {
          ok: false,
          error:
            "El vehículo ya tiene una reserva que coincide con esas fechas o no está disponible. Elige otro rango.",
        };
      }
      if (error.status === 400) {
        return { ok: false, error: error.message };
      }
    }
    console.error("[catalog] Error al crear la reserva:", (error as Error).message);
    return {
      ok: false,
      error: "No pudimos registrar la reserva. Por favor, inténtalo de nuevo en unos segundos.",
    };
  }

  redirect(`/catalogo/gracias?numero=${encodeURIComponent(numero)}`);
}
