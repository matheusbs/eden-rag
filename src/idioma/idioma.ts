import { useSyncExternalStore } from 'react';

import nomes from './nomes.json';
import textos from './textos.json';

export type Idioma = 'pt' | 'en' | 'es';

export const IDIOMAS: { valor: Idioma; nome: string }[] = [
  { valor: 'pt', nome: 'Português' },
  { valor: 'en', nome: 'English' },
  { valor: 'es', nome: 'Español' },
];

/** Cada texto em português com a versão em inglês e em espanhol. */
type Traducoes = Record<string, string[]>;
const TEXTOS: Traducoes = textos;
/** Nomes do jogo, como o cliente do servidor LATAM mostra em cada idioma. */
const NOMES: Traducoes = nomes;

let atual: Idioma = 'pt';
const ouvintes = new Set<() => void>();

export function idiomaAtual(): Idioma {
  return atual;
}

export function definirIdioma(idioma: Idioma): void {
  if (idioma === atual) return;
  atual = idioma;
  for (const avisar of ouvintes) avisar();
}

/** Redesenha quem usa quando o idioma muda. */
export function useIdioma(): Idioma {
  return useSyncExternalStore(
    (avisar) => {
      ouvintes.add(avisar);
      return () => ouvintes.delete(avisar);
    },
    idiomaAtual,
    idiomaAtual,
  );
}

function procurar(traducoes: Traducoes, texto: string): string | undefined {
  if (atual === 'pt' || !Object.hasOwn(traducoes, texto)) return undefined;
  return traducoes[texto][atual === 'en' ? 0 : 1];
}

/**
 * Traduz um texto da tela. Quem chama escreve em português, e o que varia entra por número:
 * `t('{0} de {1}', feitas, total)`. Sem tradução, fica em português.
 */
export function t(texto: string, ...valores: (string | number)[]): string {
  return (procurar(TEXTOS, texto) ?? texto).replace(/\{(\d)\}/g, (_, posicao: string) =>
    String(valores[Number(posicao)]),
  );
}

const E = { pt: ' e ', en: ' and ', es: ' y ' };
const ITEM = { pt: '(item)', en: '(item)', es: '(objeto)' };
const andar = (numero: string) => (atual === 'en' ? `${numero}F` : `${numero}.º piso`);

/** Traduz um dado do jogo, inclusive os compostos, como "30 Pesadelo Sombrio" ou "Rudus 3º andar". */
export function traduzirNome(texto: string): string {
  if (atual === 'pt') return texto;
  const direto = procurar(NOMES, texto) ?? procurar(TEXTOS, texto);
  if (direto !== undefined) return direto;

  if (texto.includes(' + ')) return texto.split(' + ').map(traduzirNome).join(' + ');
  const partes = texto.split(/(?:, | e )(?=\d+ \S)/);
  if (partes.length > 1) {
    const traduzidas = partes.map(traduzirNome);
    const ultima = traduzidas.pop();
    return traduzidas.join(', ') + E[atual] + ultima;
  }
  let achado = /^(.+) · Nv\. (\d+)$/.exec(texto);
  if (achado) return t('{0} · Nv. {1}', traduzirNome(achado[1]), achado[2]);
  achado = /^Nível (\d+)(?: a (\d+))?$/.exec(texto);
  if (achado) {
    const ate = achado[2] ? ` ${atual === 'en' ? 'to' : 'a'} ${achado[2]}` : '';
    return `${atual === 'en' ? 'Level' : 'Nivel'} ${achado[1]}${ate}`;
  }
  achado = /^Agência: (.+)$/.exec(texto);
  if (achado) return traduzirNome(achado[1]);
  achado = /^monstros em (.+)$/.exec(texto);
  if (achado) return `${atual === 'en' ? 'monsters in' : 'monstruos en'} ${achado[1]}`;
  achado = /^(\d[\d.]*º?) (.+)$/.exec(texto);
  if (achado && !achado[1].endsWith('º')) return `${achado[1]} ${traduzirNome(achado[2])}`;
  if (texto.endsWith(' (item)')) return `${traduzirNome(texto.slice(0, -7))} ${ITEM[atual]}`;
  achado = /^(.+?) \((.+)\)$/.exec(texto);
  if (achado) return `${traduzirNome(achado[1])} (${traduzirNome(achado[2])})`;
  achado = /^(.+) (\d+)º (?:piso|andar)$/.exec(texto);
  if (achado) return `${traduzirNome(achado[1])} ${andar(achado[2])}`;
  return texto;
}

/** Todas as versões de um nome, para a busca achar em qualquer idioma. */
export function nomeEmTodosOsIdiomas(texto: string): string {
  const antes = atual;
  const versoes = IDIOMAS.map(({ valor }) => {
    atual = valor;
    return traduzirNome(texto);
  });
  atual = antes;
  return [...new Set(versoes)].join(' ');
}

/** Traduz os nomes de uma lista de opções fixa. */
export function traduzirOpcoes<T extends { nome: string }>(opcoes: T[]): T[] {
  return opcoes.map((opcao) => ({ ...opcao, nome: traduzirNome(opcao.nome) }));
}

/** O idioma do navegador ou do aparelho; quem não usa português nem espanhol vê em inglês. */
export function idiomaDoAparelho(): Idioma {
  const local =
    typeof navigator !== 'undefined' && navigator.language
      ? navigator.language
      : Intl.DateTimeFormat().resolvedOptions().locale;
  const codigo = local.slice(0, 2).toLowerCase();
  return codigo === 'pt' || codigo === 'es' ? codigo : 'en';
}
