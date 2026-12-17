import { Alert } from './Alert';

type Props = { message: string | null; onRetry: () => void };

export function LoadError({ message, onRetry }: Props) {
  if (!message) return null;
  return (
    <div className="load-error">
      <Alert message={message} />
      <button type="button" className="link link-button" onClick={onRetry}>
        Réessayer
      </button>
    </div>
  );
}
