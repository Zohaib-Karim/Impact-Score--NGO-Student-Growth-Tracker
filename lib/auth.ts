import { getStoredUser, logout } from "@/lib/api-client"
import type { SessionUser, UserRole } from "@/lib/api-client"

export type User = SessionUser
export const getCurrentUser = getStoredUser
export { logout }

export function requireAuth(allowedRoles?: UserRole[]) {
  const user = getCurrentUser()

  if (!user || (allowedRoles && !allowedRoles.includes(user.role))) {
    if (typeof window !== "undefined") window.location.assign("/")
    return null
  }

  return user
}
