import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { session } from './session';
import { useSession } from './useSession';

export function RequireAuth() {
  const { isAuthenticated } = useSession();
  const location = useLocation();

  useEffect(() => {
    const check = () => {
      if (session.get().tokens) session.ensureFresh().catch(() => undefined);
    };
    check();
    window.addEventListener('focus', check);
    return () => window.removeEventListener('focus', check);
  }, []);

  if (!isAuthenticated) {
    return <Navigate to="/connexion" replace state={{ from: location }} />;
  }
  return <Outlet />;
}

export function GuestOnly() {
  const { isAuthenticated } = useSession();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } } | null)?.from;

  if (isAuthenticated)
    return <Navigate to={from?.pathname ?? '/restaurants'} replace />;
  return <Outlet />;
}
