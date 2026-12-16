import {
  ChevronRight,
  LogOut,
  ReceiptText,
  Settings,
  User,
} from 'lucide-react';
import { Link } from 'react-router';
import { session } from '../auth/session';
import { useSession } from '../auth/useSession';

export function ProfilePage() {
  const { profile } = useSession();
  const fullName = [profile?.firstName, profile?.lastName]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <h1>Profil</h1>
      <section className="identity">
        <span className="avatar" aria-hidden="true">
          {fullName.charAt(0).toUpperCase() || 'G'}
        </span>
        <div>
          <p className="identity-name">{fullName}</p>
          <p className="muted">{profile?.email}</p>
        </div>
      </section>
      <nav className="menu" aria-label="Mon compte">
        <Link className="menu-item" to="/commandes">
          <ReceiptText size={20} />
          Mes commandes
          <ChevronRight size={20} />
        </Link>
        <Link className="menu-item" to="/profil/informations">
          <User size={20} />
          Informations personnelles
          <ChevronRight size={20} />
        </Link>
        <Link className="menu-item" to="/profil/preferences">
          <Settings size={20} />
          Mes préférences
          <ChevronRight size={20} />
        </Link>
        <button
          type="button"
          className="menu-item danger"
          onClick={() => void session.logout()}
        >
          <LogOut size={20} />
          Se déconnecter
        </button>
      </nav>
    </>
  );
}
