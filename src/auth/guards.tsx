import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import type { Profile } from './profile';
import { session } from './session';
import { useSession } from './useSession';

const isCourier = (profile: Profile | null) => profile?.role === 'Courier';

// Page d'accueil selon le rôle : espace livreur ou restaurants
export const homePath = (profile: Profile | null) =>
  isCourier(profile) ? '/livreur' : '/restaurants';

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

// Le livreur n'a accès qu'à son espace, les autres comptes qu'à la commande en ligne
export function RequireSpace({ space }: { space: 'client' | 'courier' }) {
  const { profile } = useSession();
  if (isCourier(profile) !== (space === 'courier')) {
    return <Navigate to={homePath(profile)} replace />;
  }
  return <Outlet />;
}

export function GuestOnly() {
  const { isAuthenticated, profile } = useSession();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } } | null)?.from;

  if (isAuthenticated)
    return <Navigate to={from?.pathname ?? homePath(profile)} replace />;
  return <Outlet />;
}
