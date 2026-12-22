import { Navigate, Outlet } from 'react-router-dom';
import { LoadingScreen } from '@/components/common';
import { useAuth } from '@/contexts/AuthContext';

export function PublicOnlyRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen message="Checking session…" />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
