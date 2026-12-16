const euros = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
});

export const formatPrice = (cents: number) => euros.format(cents / 100);

export const formatDelay = (minutes: number) =>
  `${minutes}–${minutes + 10} min`;
