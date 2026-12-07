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

const SEM_FOTO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdecee"/><stop offset="1" stop-color="#f7d7db"/></linearGradient></defs>' +
      '<rect width="480" height="320" fill="url(#g)"/>' +
      '<g fill="none" stroke="#e63946" stroke-width="10" stroke-linecap="round" opacity=".55">' +
      '<circle cx="240" cy="160" r="62"/><path d="M150 100v56m-14-56v40c0 10 6 16 14 16s14-6 14-16v-40M150 156v70M330 100c-16 6-22 26-22 50s8 32 22 32v44"/></g>' +
      '<text x="240" y="282" font-family="Inter,Arial,sans-serif" font-size="22" text-anchor="middle" fill="#c92c38" opacity=".75">Foto em breve</text></svg>',
  );

/**
 * URL da foto do prato no tamanho certo para a tela (celular baixa ~5x menos dados).
 * Imagens do Unsplash aceitam largura, qualidade e formato moderno (WebP/AVIF) pela URL.
 * Sem foto → ilustração neutra, em vez de uma imagem que não combina com o prato.
 */
export function foto(url: string | null | undefined, largura = 480): string {
  if (!url) return SEM_FOTO;
  if (url.startsWith('https://images.unsplash.com/')) {
    return `${url.split('?')[0]}?w=${largura}&q=70&auto=format&fit=crop`;
  }
  return url;
}
