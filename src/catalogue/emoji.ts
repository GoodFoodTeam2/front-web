const CUISINE_EMOJIS: Record<string, string> = {
  burgers: '🍔',
  francaise: '🥘',
  poke: '🥗',
  italienne: '🍝',
  japonaise: '🍣',
  healthy: '🥑',
};

export function restaurantEmoji(cuisines: { slug: string }[]) {
  const known = cuisines.find(({ slug }) => CUISINE_EMOJIS[slug]);
  return known ? CUISINE_EMOJIS[known.slug]! : '🍽️';
}

export const productEmoji = (isVegetarian: boolean) =>
  isVegetarian ? '🥗' : '🍽️';
