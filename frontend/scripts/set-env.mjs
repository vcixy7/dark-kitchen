// Gera src/environments/environment.prod.ts a partir da variável API_URL (se definida).
// Uso na Vercel/Netlify: defina API_URL=https://<sua-api>.onrender.com/api e rode "npm run build:prod".
import { writeFileSync } from 'node:fs';

const apiUrl = process.env.API_URL?.trim();
if (!apiUrl) {
  console.log('[set-env] API_URL não definida: mantendo src/environments/environment.prod.ts');
  process.exit(0);
}
if (!/^https?:\/\/[^\s'"`]+$/.test(apiUrl)) {
  console.error('[set-env] API_URL inválida:', apiUrl);
  process.exit(1);
}
const content = `// Gerado por scripts/set-env.mjs — não edite à mão no CI.
export const environment = {
  production: true,
  apiUrl: '${apiUrl.replace(/\/+$/, '')}',
};
`;
writeFileSync(new URL('../src/environments/environment.prod.ts', import.meta.url), content);
console.log('[set-env] environment.prod.ts gerado com apiUrl =', apiUrl);
