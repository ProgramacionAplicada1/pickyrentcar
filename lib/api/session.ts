import { cookies } from "next/headers"

import { SESSION_COOKIE } from "@/lib/api/server"

// Igual que JWT_EXPIRES_IN del API (7 días).
const SESSION_MAX_AGE = 60 * 60 * 24 * 7

/** Solo en Server Actions o Route Handlers. */
export async function setSession(token: string) {
  ;(await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  })
}

export async function clearSession() {
  ;(await cookies()).delete(SESSION_COOKIE)
}
