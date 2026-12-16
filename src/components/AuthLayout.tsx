import type { ReactNode } from 'react';

type Props = { title: string; subtitle: string; children: ReactNode };

export function AuthLayout({ title, subtitle, children }: Props) {
  return (
    <main className="auth">
      <header className="auth-brand">
        <span className="brand-mark" aria-hidden="true">
          G
        </span>
        <p className="auth-name">GoodFood</p>
        <p>Vos restaurants préférés livrés chez vous</p>
      </header>
      <section className="card auth-card">
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
        {children}
      </section>
    </main>
  );
}
