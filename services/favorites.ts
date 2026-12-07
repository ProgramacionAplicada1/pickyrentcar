import { apiOrNull } from "@/lib/api/server"
import { getCurrentUser } from "@/services/auth"

/** IDs de los vehículos favoritos del cliente con sesión (vacío si no hay o no es cliente). */
export async function getFavoriteVehicleIds(): Promise<string[]> {
  const user = await getCurrentUser()
  if (user?.role !== "cliente") return []

  const data = await apiOrNull<{ vehicleId: string }[]>("/favoritos")
  return (data ?? []).map((f) => String(f.vehicleId ?? "")).filter(Boolean)
}
