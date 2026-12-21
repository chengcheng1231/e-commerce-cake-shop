import type { AdminUser } from '@cake-shop/shared'
import { Navigate, Outlet } from 'react-router'

interface ProtectedRouteProps {
  admin: AdminUser | null
}

export function ProtectedRoute({ admin }: ProtectedRouteProps) {
  return admin ? <Outlet /> : <Navigate to="/login" replace />
}
