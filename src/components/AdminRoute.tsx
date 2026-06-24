import { Navigate } from 'react-router-dom'

export default function AdminRoute({ children }: { children: React.ReactNode }) {
  const isAdmin = sessionStorage.getItem('isAdmin') === 'true'
  return isAdmin ? <>{children}</> : <Navigate to="/admin/login" replace />
}
