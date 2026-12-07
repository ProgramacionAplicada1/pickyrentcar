"use server"

import { revalidatePath } from "next/cache"

import { api, errorMessage } from "@/lib/api/server"
import { clearSession, setSession } from "@/lib/api/session"
import { homeForRole, type AuthRole } from "@/services/auth"

type AuthResponse = { token: string; usuario: { rol: AuthRole } }

export type AuthResult = { ok: true; redirectTo: string } | { ok: false; error: string }

/** Solo rutas internas ("/catalogo/…"), nunca a otro sitio. */
function safeNext(next: string | undefined): string | null {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null
}

async function startSession(data: AuthResponse, next?: string): Promise<AuthResult> {
  await setSession(data.token)
  revalidatePath("/", "layout")
  const home = homeForRole(data.usuario.rol)
  // "next" solo aplica al cliente (p. ej. volver a reservar tras iniciar sesión).
  return { ok: true, redirectTo: data.usuario.rol === "cliente" ? (safeNext(next) ?? home) : home }
}

export async function loginAction(input: {
  email: string
  password: string
  next?: string
}): Promise<AuthResult> {
  try {
    const data = await api<AuthResponse>("/auth/login", {
      method: "POST",
      auth: false,
      body: { email: input.email.trim(), password: input.password },
    })
    return startSession(data, input.next)
  } catch (error) {
    const message = errorMessage(error, "No se pudo iniciar sesión. Inténtalo de nuevo.")
    return {
      ok: false,
      error: message === "Credenciales inválidas" ? "Correo o contraseña incorrectos." : message,
    }
  }
}

/** Todas las cuentas nuevas son de cliente; para ser admin se envía una solicitud. */
export async function registerAction(input: {
  nombre: string
  email: string
  password: string
  next?: string
}): Promise<AuthResult> {
  try {
    const data = await api<AuthResponse>("/auth/register", {
      method: "POST",
      auth: false,
      body: { nombre: input.nombre.trim(), email: input.email.trim(), password: input.password },
    })
    return startSession(data, input.next)
  } catch (error) {
    const message = errorMessage(error, "No se pudo crear la cuenta. Inténtalo de nuevo.")
    return {
      ok: false,
      error: message.includes("Ya existe") ? "Ya existe una cuenta con este correo." : message,
    }
  }
}

/** "Sign in with Google": el navegador obtiene la credencial (ID token) y el API la verifica. */
export async function googleLoginAction(input: {
  credential: string
  next?: string
}): Promise<AuthResult> {
  try {
    const data = await api<AuthResponse>("/auth/google", {
      method: "POST",
      auth: false,
      body: { credential: input.credential },
    })
    return startSession(data, input.next)
  } catch (error) {
    return { ok: false, error: errorMessage(error, "No se pudo entrar con Google.") }
  }
}

export async function logoutAction(): Promise<void> {
  await clearSession()
  revalidatePath("/", "layout")
}

/** Cambia la contraseña (o la crea si la cuenta solo entraba con Google). */
export async function changePasswordAction(input: {
  actual?: string
  nueva: string
}): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  try {
    const data = await api<{ mensaje: string; token: string }>("/auth/password", {
      method: "PUT",
      body: { actual: input.actual || undefined, nueva: input.nueva },
    })
    // Los tokens anteriores dejan de valer: se guarda el nuevo.
    await setSession(data.token)
    return { ok: true, message: data.mensaje }
  } catch (error) {
    return { ok: false, error: errorMessage(error, "No se pudo cambiar la contraseña.") }
  }
}

export async function requestPasswordResetAction(
  email: string,
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  try {
    const data = await api<{ mensaje: string }>("/auth/recuperar", {
      method: "POST",
      auth: false,
      body: { email: email.trim() },
    })
    return { ok: true, message: data.mensaje }
  } catch (error) {
    return { ok: false, error: errorMessage(error, "No se pudo enviar el correo.") }
  }
}

/** Guarda la contraseña nueva con el código de 6 dígitos que llegó por correo. */
export async function resetPasswordAction(input: {
  email: string
  codigo: string
  nueva: string
}): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  try {
    const data = await api<{ mensaje: string }>("/auth/restablecer", {
      method: "POST",
      auth: false,
      body: { email: input.email.trim(), codigo: input.codigo.trim(), nueva: input.nueva },
    })
    return { ok: true, message: data.mensaje }
  } catch (error) {
    return { ok: false, error: errorMessage(error, "No se pudo cambiar la contraseña.") }
  }
}
