import { LogOut } from 'lucide-react';
import { Link, Outlet, ScrollRestoration } from 'react-router';
import { session } from '../auth/session';

export function CourierLayout() {
  return (
    <>
      <header className="topbar">
        <Link className="brand" to="/livreur">
          <span className="brand-mark" aria-hidden="true">
            G
          </span>
          GoodFood <span className="tag small">Livreur</span>
        </Link>
        <nav className="topbar-actions">
          <button
            type="button"
            className="topbar-action icon-button"
            aria-label="Se déconnecter"
            onClick={() => void session.logout()}
          >
            <LogOut size={20} />
          </button>
        </nav>
      </header>
      <main className="page">
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  );
}
