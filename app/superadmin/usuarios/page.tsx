import type { Metadata } from "next"

import { PageContainer, PageHeader } from "@/components/page-header"
import { UsersTable } from "@/components/superadmin/users-table"
import { listSystemUsers } from "@/services/admin-requests"
import { getCurrentUser } from "@/services/auth"

export const metadata: Metadata = { title: "Usuarios" }

// El acceso (solo superadmin) lo controla app/superadmin/layout.tsx.
export default async function SuperadminUsersPage() {
  const [user, users] = await Promise.all([getCurrentUser(), listSystemUsers()])

  return (
    <PageContainer>
      <PageHeader
        title="Usuarios"
        description="Todas las cuentas de la plataforma. Da o quita el rol de administrador desde aquí."
      />
      <UsersTable users={users} currentUserId={user?.id ?? ""} />
    </PageContainer>
  )
}
