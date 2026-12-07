import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { ApiError, api, apiOrNull } from "@/lib/api/server"
import { mapVehicle, type ApiReservation, type ApiVehicle } from "@/lib/api/types"
import {
  validateVehicleForm,
  type VehicleFieldErrors,
} from "@/app/dashboard/vehicles/validations"
import { MAX_VEHICLE_IMAGES } from "@/app/dashboard/vehicles/types"

// ============================================================================
// Types
// ============================================================================

export type VehicleRow = {
  id: string
  nombre: string | null
  plate: string
  brand: string
  model: string
  year: number
  color: string | null
  seats: number | null
  status: string
  transmission: string
  fuel_type: string
  category: string
  daily_price: number
  notes: string | null
  image_urls: string[]
  created_at: string
  updated_at?: string
}

export type VehicleFull = VehicleRow & {
  updated_at: string
}

export type VehicleStats = {
  total: number
  available: number
  inUse: number
  maintenance: number
}

export type VehicleActionResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: VehicleFieldErrors }

export type { VehicleFormData, VehicleFieldErrors } from "@/app/dashboard/vehicles/validations"

// ============================================================================
// Helpers
// ============================================================================

function readImageSlots(formData: FormData): {
  files: (File | null)[]
  existing: string[]
} {
  const files: (File | null)[] = []
  const existing: string[] = []

  for (let slot = 1; slot <= MAX_VEHICLE_IMAGES; slot++) {
    const fileEntry = formData.get(`image_file_${slot}`)
    const urlEntry = String(formData.get(`image_url_${slot}`) ?? "").trim()
    files.push(fileEntry instanceof File && fileEntry.size > 0 ? fileEntry : null)
    if (urlEntry) existing.push(urlEntry)
  }

  return { files, existing }
}

/** Borra fotos del almacenamiento (el API solo borra las de la carpeta del admin). */
async function removeImages(urls: string[]) {
  if (urls.length === 0) return
  try {
    await api("/archivos/vehiculos", { method: "DELETE", body: { urls: urls.slice(0, 20) } })
  } catch (error) {
    console.error("[vehicles] No se pudieron borrar fotos:", (error as Error).message)
  }
}

function toVehicleFull(v: ApiVehicle): VehicleFull {
  const m = mapVehicle(v)
  return { ...m, updated_at: m.updated_at }
}

/** Datos del formulario (ya validados) en el formato del API. */
function toApiBody(data: import("@/app/dashboard/vehicles/validations").VehicleFormData, imageUrls: string[]) {
  return {
    nombre: data.nombre || undefined,
    plate: data.plate,
    brand: data.brand,
    model: data.model,
    year: data.year,
    color: data.color || undefined,
    seats: data.seats ?? undefined,
    status: data.status,
    transmission: data.transmission || undefined,
    fuelType: data.fuel_type || undefined,
    category: data.category || undefined,
    dailyPrice: data.daily_price,
    notes: data.notes ?? null,
    imageUrls,
  }
}

function saveError(error: unknown): VehicleActionResult {
  if (error instanceof ApiError) {
    if (error.status === 409) {
      return {
        ok: false,
        error: "Ya existe un vehículo con esa placa.",
        fieldErrors: { plate: "Esta placa ya está registrada." },
      }
    }
    if (error.status === 401) {
      return { ok: false, error: "Tu sesión ha expirado. Inicia sesión de nuevo." }
    }
    if (error.status === 400) return { ok: false, error: error.message }
  }
  return { ok: false, error: "No se pudo guardar el vehículo. Inténtalo de nuevo." }
}

const PENDING_UPLOAD: VehicleActionResult = {
  ok: false,
  error:
    "Las imágenes deben subirse desde el formulario antes de enviar. Recarga la página e inténtalo de nuevo.",
  fieldErrors: { images: "Subida pendiente. Recarga e inténtalo de nuevo." },
}

// ============================================================================
// Queries (el API devuelve solo los vehículos del admin)
// ============================================================================

export async function listVehicles(): Promise<VehicleRow[]> {
  const data = await apiOrNull<ApiVehicle[]>("/vehiculos")
  return (data ?? []).map(mapVehicle)
}

export async function getVehicleById(
  id: string,
): Promise<VehicleFull | null> {
  const data = await apiOrNull<ApiVehicle>(`/vehiculos/${encodeURIComponent(id)}`)
  return data ? toVehicleFull(data) : null
}

export async function getVehicleStats(): Promise<VehicleStats> {
  const vehicles = await listVehicles()
  return {
    total: vehicles.length,
    available: vehicles.filter((v) => v.status === "available").length,
    inUse: vehicles.filter((v) => v.status === "in_use").length,
    maintenance: vehicles.filter((v) => v.status === "maintenance").length,
  }
}

export async function getMostRentedVehicles() {
  const [vehicles, reservations] = await Promise.all([
    listVehicles(),
    apiOrNull<ApiReservation[]>("/reservas"),
  ])

  const counts = new Map<string, number>()
  for (const r of reservations ?? []) {
    counts.set(r.vehicleId, (counts.get(r.vehicleId) ?? 0) + 1)
  }

  return vehicles
    .map((vehicle) => ({
      nombre: vehicle.nombre ?? `${vehicle.brand} ${vehicle.model}`,
      reservas: counts.get(vehicle.id) ?? 0,
    }))
    .sort((a, b) => b.reservas - a.reservas)
    .slice(0, 5)
}

// ============================================================================
// Mutations
// ============================================================================

export async function createVehicle(
  _prev: VehicleActionResult | undefined,
  formData: FormData,
): Promise<VehicleActionResult> {
  const validation = validateVehicleForm(formData)
  if (!validation.ok) {
    return {
      ok: false,
      error: "Revisa los campos resaltados.",
      fieldErrors: validation.errors,
    }
  }

  const { files, existing } = readImageSlots(formData)
  if (files.some((f) => f !== null)) return PENDING_UPLOAD

  try {
    await api("/vehiculos", { method: "POST", body: toApiBody(validation.data, existing) })
  } catch (error) {
    // Las fotos ya subidas quedarían huérfanas.
    await removeImages(existing)
    return saveError(error)
  }

  revalidatePath("/dashboard")
  revalidatePath("/dashboard/vehicles")
  redirect("/dashboard/vehicles")
}

export async function updateVehicle(
  id: string,
  _prev: VehicleActionResult | undefined,
  formData: FormData,
): Promise<VehicleActionResult> {
  const validation = validateVehicleForm(formData)
  if (!validation.ok) {
    return {
      ok: false,
      error: "Revisa los campos resaltados.",
      fieldErrors: validation.errors,
    }
  }

  const current = await getVehicleById(id)
  if (!current) {
    return { ok: false, error: "El vehículo no existe o fue eliminado." }
  }

  const { files, existing: imageUrls } = readImageSlots(formData)
  if (files.some((f) => f !== null)) return PENDING_UPLOAD

  try {
    await api(`/vehiculos/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: toApiBody(validation.data, imageUrls),
    })
  } catch (error) {
    return saveError(error)
  }

  // Fotos que estaban y ya no: se borran del almacenamiento.
  await removeImages(current.image_urls.filter((u) => !imageUrls.includes(u)))

  revalidatePath("/dashboard")
  revalidatePath("/dashboard/vehicles")
  revalidatePath(`/dashboard/vehicles/${id}`)
  redirect(`/dashboard/vehicles/${id}`)
}

/**
 * Elimina el vehículo. Debe estar en mantenimiento y sin renta ni reservas por
 * venir. Si tiene historial de reservas el API lo marca como eliminado (soft
 * delete) y conserva sus reservas; si no, lo borra de verdad.
 */
export async function deleteVehicle(
  id: string,
): Promise<{ ok: boolean; error?: string; message?: string }> {
  const current = await getVehicleById(id)
  if (!current) return { ok: false, error: "El vehículo no existe o fue eliminado." }

  let result: { conservado: boolean; mensaje: string }
  try {
    result = await api(`/vehiculos/${encodeURIComponent(id)}`, { method: "DELETE" })
  } catch (error) {
    // 409: no está en mantenimiento, está rentado o tiene reservas por venir.
    if (error instanceof ApiError && (error.status === 409 || error.status === 404)) {
      return { ok: false, error: error.message }
    }
    return { ok: false, error: "No se pudo eliminar el vehículo." }
  }

  // Con historial de reservas se conserva (soft delete) junto con sus fotos.
  if (!result.conservado) await removeImages(current.image_urls)

  revalidatePath("/dashboard")
  revalidatePath("/dashboard/vehicles")
  revalidatePath(`/dashboard/vehicles/${id}`)
  return { ok: true, message: result.mensaje }
}
