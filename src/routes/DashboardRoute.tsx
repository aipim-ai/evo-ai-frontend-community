import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { canSeeDashboard } from '@/constants/roles';

/** Keeps agents off the Dashboard: they land on Conversations instead. */
export default function DashboardRoute({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (!canSeeDashboard(user?.role?.key)) return <Navigate to="/conversations" replace />;
  return <>{children}</>;
}
