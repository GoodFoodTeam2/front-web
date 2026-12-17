import { Eye, EyeOff, type LucideIcon } from 'lucide-react';
import { useId, useState, type InputHTMLAttributes } from 'react';

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon?: LucideIcon;
};

export function Field({ label, icon: Icon, type = 'text', ...props }: Props) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const Toggle = visible ? EyeOff : Eye;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="control">
        {Icon && <Icon size={18} aria-hidden="true" />}
        <input
          id={id}
          type={isPassword && visible ? 'text' : type}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            className="icon-button"
            aria-label={visible ? 'Masquer la saisie' : 'Afficher la saisie'}
            onClick={() => setVisible(!visible)}
          >
            <Toggle size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
