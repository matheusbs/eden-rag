// O GitHub Pages não permite definir cabeçalhos HTTP, então a política de segurança vai no HTML.
// Roda depois da exportação para não atrapalhar o servidor de desenvolvimento.
import { readFile, writeFile } from 'node:fs/promises';

const ARQUIVO = new URL('../dist/index.html', import.meta.url);

const POLITICA = [
  "default-src 'none'",
  "script-src 'self'",
  // O react-native-web cria as folhas de estilo em tempo de execução.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

const html = await readFile(ARQUIVO, 'utf8');
if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(html)) {
  throw new Error('O HTML exportado tem script embutido, que a política de segurança bloquearia.');
}
const protegido = html.replace(
  /<head>/i,
  `<head>\n    <meta http-equiv="Content-Security-Policy" content="${POLITICA}" />\n    <meta name="referrer" content="no-referrer" />\n    <meta name="color-scheme" content="light dark" />`,
);
if (protegido === html) throw new Error('Não encontrei <head> em dist/index.html.');
await writeFile(ARQUIVO, protegido);
console.log('Política de segurança incluída em dist/index.html.');
