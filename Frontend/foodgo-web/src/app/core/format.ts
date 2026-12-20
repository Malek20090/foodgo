/** 15.5 → « 15,500 DT » (format tunisien, 3 décimales). */
export function dt(n: number | null | undefined): string {
  return (n ?? 0).toFixed(3).replace('.', ',') + ' DT';
}

/** Date ISO → « 20:18 ». */
export function hhmm(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}
