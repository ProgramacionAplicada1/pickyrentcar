"use server"

import {
  confirmPago as confirmPagoService,
  rejectPago as rejectPagoService,
  type PagoMutationResult,
} from "@/services/payments"

export async function confirmPago(pagoId: string): Promise<PagoMutationResult> {
  return confirmPagoService(pagoId)
}

export async function rejectPago(
  pagoId: string,
  motivo: string,
): Promise<PagoMutationResult> {
  return rejectPagoService(pagoId, motivo)
}
