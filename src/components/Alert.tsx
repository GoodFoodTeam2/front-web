type Props = { message: string | null; tone?: 'error' | 'success' };

export function Alert({ message, tone = 'error' }: Props) {
  if (!message) return null;
  return (
    <p className={`alert alert-${tone}`} role="alert">
      {message}
    </p>
  );
}
