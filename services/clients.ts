import { apiOrNull } from "@/lib/api/server";
import { toDateOnly, type ApiReservation } from "@/lib/api/types";

export type TipoCliente = "registrado" | "invitado";

type ClienteAcumulador = CLIENTE & {
  reservationStatuses: string[];
};
 
export type EstadoCliente = "pendiente_pago" | "activo" | "finalizado";

export type CLIENTE = {
  id: string | null;
  nombre: string;
  email: string;
  telefono: string;
  tipo: TipoCliente;
  estado: EstadoCliente;
  reservas: number;
  totalPagado: number;
  ultimaReserva: string;
};

/** Lo pagado de verdad: suma de pagos completados de la reserva. */
function paidAmount(reservation: ApiReservation): number {
  return (reservation.pagos ?? [])
    .filter((p) => p.estado === "completado")
    .reduce((acc, p) => acc + Number(p.monto), 0);
}

/** Reservas de los vehículos del admin (el API ya filtra por dueño). */
async function fetchOwnReservations(): Promise<ApiReservation[]> {
  return (await apiOrNull<ApiReservation[]>("/reservas")) ?? [];
}

function estadoDe(statuses: string[]): EstadoCliente {
  if (statuses.some((s) => s === "activa" || s === "confirmada")) return "activo";
  if (statuses.every((s) => s === "finalizada")) return "finalizado";
  return "pendiente_pago";
}

export async function getClientsByOwner(): Promise<CLIENTE[]> {
  const reservaciones = await fetchOwnReservations();

  const estadosValidos = ["pendiente_pago", "confirmada", "activa", "finalizada"];
  const clientsMap = new Map<string, ClienteAcumulador>();

  for (const reservacion of reservaciones) {
    if (!estadosValidos.includes(reservacion.status)) continue;

    // Invitados (reservas antiguas sin cuenta): se agrupan por correo o teléfono.
    const key =
      reservacion.clientId ??
      reservacion.clientEmail?.toLowerCase() ??
      reservacion.clientPhone ??
      reservacion.id;

    if (!clientsMap.has(key)) {
      clientsMap.set(key, {
        id: reservacion.clientId,
        nombre: reservacion.clientName,
        email: reservacion.clientEmail ?? "",
        telefono: reservacion.clientPhone ?? "",
        tipo: reservacion.clientId ? "registrado" : "invitado",
        estado: "pendiente_pago",
        reservas: 0,
        totalPagado: 0,
        ultimaReserva: reservacion.createdAt,
        reservationStatuses: [],
      });
    }

    const client = clientsMap.get(key)!;
    client.reservas++;
    client.totalPagado += paidAmount(reservacion);
    if (new Date(reservacion.createdAt) > new Date(client.ultimaReserva)) {
      client.ultimaReserva = reservacion.createdAt;
    }
    client.reservationStatuses.push(reservacion.status);
  }

  return Array.from(clientsMap.values()).map(
    ({ reservationStatuses, ...client }) => ({
      ...client,
      estado: estadoDe(reservationStatuses),
    }),
  );
}

export async function getClientDetails(clientId: string) {
  const reservations = (await fetchOwnReservations())
    .filter((r) => r.clientId === clientId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  if (reservations.length === 0) return null;

  const first = reservations[0];
  const client: CLIENTE = {
    id: first.clientId,
    nombre: first.clientName,
    email: first.clientEmail ?? "",
    telefono: first.clientPhone ?? "",
    tipo: "registrado",
    estado: estadoDe(reservations.map((r) => r.status)),
    reservas: reservations.length,
    totalPagado: reservations.reduce((total, r) => total + paidAmount(r), 0),
    ultimaReserva: first.createdAt,
  };

  const totalGastado = reservations.reduce(
    (total, r) => total + Number(r.totalPrice),
    0,
  );

  return {
    client,
    reservations: reservations.map((r) => ({
      id: r.id,
      numero: r.numero,
      client_id: r.clientId,
      client_name: r.clientName,
      client_email: r.clientEmail,
      client_phone: r.clientPhone,
      start_date: toDateOnly(r.startDate),
      end_date: toDateOnly(r.endDate),
      total_price: Number(r.totalPrice),
      status: r.status,
      created_at: r.createdAt,
      vehicle: { brand: r.vehiculo.brand, model: r.vehiculo.model },
    })),
    totalGastado,
  };
}
