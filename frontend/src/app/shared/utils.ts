/** Data local no formato yyyy-MM-dd (para inputs type=date e query params). */
export function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function diasAtras(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoDate(d);
}

/** Remove chaves vazias para enviar formulários limpos à API. */
export function limpar<T extends Record<string, unknown>>(obj: T): T {
  const r: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    r[k] = typeof v === 'string' ? (v.trim() === '' ? null : v.trim()) : v;
  }
  return r as T;
}
