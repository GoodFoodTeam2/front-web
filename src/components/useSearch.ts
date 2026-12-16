import { useEffect, useState } from 'react';

const DELAY_MS = 300;

export function useSearch() {
  const [value, setValue] = useState('');
  const [term, setTerm] = useState('');

  useEffect(() => {
    const trimmed = value.trim();
    // Le Catalogue refuse les recherches d'un seul caractère
    const timer = setTimeout(
      () => setTerm(trimmed.length < 2 ? '' : trimmed),
      DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [value]);

  return { value, setValue, term };
}
