interface CategoryTheme {
  bg: string;
  border: string;
  text: string;
  accentHex: string;
  badge: string;
}

export function getCategoryTheme(category: string): CategoryTheme {
  if (category === 'Testeo fijo') {
    return {
      bg: 'bg-emerald-50 dark:bg-emerald-950/25',
      border: 'border-emerald-200 dark:border-emerald-800',
      text: 'text-emerald-700 dark:text-emerald-400',
      accentHex: 'rgba(16, 185, 129, 1)',
      badge: 'bg-emerald-500 text-white',
    };
  }
  if (category === 'Alta posibilidad de testeo') {
    return {
      bg: 'bg-amber-50 dark:bg-amber-950/25',
      border: 'border-amber-200 dark:border-amber-800',
      text: 'text-amber-700 dark:text-amber-400',
      accentHex: 'rgba(245, 158, 11, 1)',
      badge: 'bg-amber-500 text-white',
    };
  }
  return {
    bg: 'bg-rose-50 dark:bg-rose-950/25',
    border: 'border-rose-200 dark:border-rose-800',
    text: 'text-rose-700 dark:text-rose-400',
    accentHex: 'rgba(239, 68, 68, 1)',
    badge: 'bg-rose-500 text-white',
  };
}
