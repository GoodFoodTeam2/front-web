import { ShoppingBag, User } from 'lucide-react';
import { Link, Outlet, ScrollRestoration } from 'react-router';
import { CartProvider } from '../cart/CartProvider';
import { useCart } from '../cart/useCart';

export function AppLayout() {
  return (
    <CartProvider>
      <Header />
      <main className="page">
        <Outlet />
      </main>
      <ScrollRestoration />
    </CartProvider>
  );
}

function Header() {
  const count = useCart().cart?.itemsCount ?? 0;

  return (
    <header className="topbar">
      <Link className="brand" to="/restaurants">
        <span className="brand-mark" aria-hidden="true">
          G
        </span>
        GoodFood
      </Link>
      <nav className="topbar-actions">
        <Link
          className="topbar-action"
          to="/panier"
          aria-label={`Panier, ${count} article${count > 1 ? 's' : ''}`}
        >
          <ShoppingBag size={20} />
          {count > 0 && <span className="badge">{count}</span>}
        </Link>
        <Link className="topbar-action" to="/profil" aria-label="Mon profil">
          <User size={20} />
        </Link>
      </nav>
    </header>
  );
}
