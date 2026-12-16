import { User } from 'lucide-react';
import { Link, Outlet } from 'react-router';

export function AppLayout() {
  return (
    <>
      <header className="topbar">
        <Link className="brand" to="/profil">
          <span className="brand-mark" aria-hidden="true">
            G
          </span>
          GoodFood
        </Link>
        <Link className="topbar-action" to="/profil" aria-label="Mon profil">
          <User size={20} />
        </Link>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </>
  );
}
