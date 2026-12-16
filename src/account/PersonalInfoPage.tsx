import { ChevronLeft } from 'lucide-react';
import { Link } from 'react-router';
import { useSession } from '../auth/useSession';

export function PersonalInfoPage() {
  const { profile } = useSession();
  const rows = [
    ['Prénom', profile?.firstName],
    ['Nom', profile?.lastName],
    ['Adresse e-mail', profile?.email],
  ];

  return (
    <>
      <Link className="back" to="/profil">
        <ChevronLeft size={18} /> Retour
      </Link>
      <h1>Informations personnelles</h1>
      <dl className="card details">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || '—'}</dd>
          </div>
        ))}
      </dl>
      <p className="muted">
        La modification du profil n’est pas disponible pour le moment.
      </p>
    </>
  );
}
