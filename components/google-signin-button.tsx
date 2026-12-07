"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

import { googleLoginAction } from "@/app/actions/auth"

/**
 * Botón oficial "Sign in with Google" (Google Identity Services). Google
 * entrega una credencial (ID token) que el API verifica y cambia por nuestro
 * JWT. Requiere NEXT_PUBLIC_GOOGLE_CLIENT_ID (el mismo Client ID web que
 * GOOGLE_CLIENT_IDS del API) y este origen en "Orígenes autorizados" de Google.
 */

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
const GSI_SRC = "https://accounts.google.com/gsi/client"

type GoogleId = {
  initialize: (options: {
    client_id: string
    callback: (response: { credential?: string }) => void
    ux_mode?: "popup"
  }) => void
  renderButton: (element: HTMLElement, options: Record<string, unknown>) => void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } }
  }
}

function loadGsi(): Promise<GoogleId> {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve(window.google.accounts.id)
    let script = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`)
    if (!script) {
      script = document.createElement("script")
      script.src = GSI_SRC
      script.async = true
      document.head.appendChild(script)
    }
    script.addEventListener("load", () =>
      window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error("gsi")),
    )
    script.addEventListener("error", () => reject(new Error("gsi")))
  })
}

export function GoogleSignInButton({
  mode = "signup",
  next,
}: {
  mode?: "signin" | "signup"
  next?: string
}) {
  const router = useRouter()
  const containerRef = React.useRef<HTMLDivElement>(null)
  const [isPending, setIsPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!CLIENT_ID) return
    let cancelled = false

    loadGsi()
      .then((gsi) => {
        if (cancelled || !containerRef.current) return
        gsi.initialize({
          client_id: CLIENT_ID,
          ux_mode: "popup",
          callback: async ({ credential }) => {
            if (!credential) return
            setError(null)
            setIsPending(true)
            const result = await googleLoginAction({ credential, next })
            if (!result.ok) {
              setError(result.error)
              setIsPending(false)
              return
            }
            router.replace(result.redirectTo)
            router.refresh()
          },
        })
        gsi.renderButton(containerRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "pill",
          text: mode === "signin" ? "signin_with" : "signup_with",
          locale: "es",
          width: containerRef.current.offsetWidth || 320,
        })
      })
      .catch(() => {
        if (!cancelled) setError("No se pudo cargar el botón de Google.")
      })

    return () => {
      cancelled = true
    }
  }, [mode, next, router])

  if (!CLIENT_ID) return null

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={containerRef}
        aria-busy={isPending}
        className="flex min-h-11 w-full justify-center data-[pending=true]:pointer-events-none data-[pending=true]:opacity-50"
        data-pending={isPending}
      />
      {error && <p className="text-center text-xs text-destructive">{error}</p>}
    </div>
  )
}
