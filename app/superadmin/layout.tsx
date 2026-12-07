import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { getCurrentUser, homeForRole } from "@/services/auth"

/** Panel del superadmin: solicitudes, usuarios y su perfil. */
export default async function SuperadminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()
  if (!user) redirect("/login")
  if (user.role !== "superadmin") redirect(homeForRole(user.role))

  const cookieStore = await cookies()
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false"

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar
        variant="superadmin"
        user={{ name: user.displayName, email: user.email, avatarUrl: user.avatarUrl }}
      />
      <SidebarInset className="min-w-0 bg-muted/30">
        <SiteHeader />
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
