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

function assinar(avisar: () => void): () => void {
  ouvintes.add(avisar);
  return () => ouvintes.delete(avisar);
}

/** Redesenha quem usa quando o idioma muda. */
export function useIdioma(): Idioma {
  return useSyncExternalStore(assinar, idiomaAtual, idiomaAtual);
}

function procurar(traducoes: Traducoes, texto: string, idioma: Idioma): string | undefined {
  if (idioma === 'pt' || !Object.hasOwn(traducoes, texto)) return undefined;
  return traducoes[texto][idioma === 'en' ? 0 : 1];
}

/**
 * Traduz um texto da tela. Quem chama escreve em português, e o que varia entra por número:
 * `t('{0} de {1}', feitas, total)`. Sem tradução, fica em português.
 */
export function t(texto: string, ...valores: (string | number)[]): string {
  return (procurar(TEXTOS, texto, atual) ?? texto).replace(/\{(\d)\}/g, (_, posicao: string) =>
    String(valores[Number(posicao)]),
  );
}

/** Pedaços fixos dos nomes compostos. */
const PARTES = {
  pt: { e: 'e', nivel: 'Nível', nv: 'Nv.', ate: 'a', monstrosEm: 'monstros em', item: '(item)' },
  en: { e: 'and', nivel: 'Level', nv: 'Lv.', ate: 'to', monstrosEm: 'monsters in', item: '(item)' },
  es: { e: 'y', nivel: 'Nivel', nv: 'Nv.', ate: 'a', monstrosEm: 'monstruos en', item: '(objeto)' },
};

function traduzirPara(idioma: Idioma, texto: string): string {
  if (idioma === 'pt') return texto;
  const direto = procurar(NOMES, texto, idioma) ?? procurar(TEXTOS, texto, idioma);
  if (direto !== undefined) return direto;

  const traduzir = (parte: string) => traduzirPara(idioma, parte);
  const { e, nivel, nv, ate, monstrosEm, item } = PARTES[idioma];

  if (texto.includes(' + ')) return texto.split(' + ').map(traduzir).join(' + ');
  const partes = texto.split(/(?:, | e )(?=\d+ \S)/);
  if (partes.length > 1) {
    const ultima = traduzir(partes.pop()!);
    return `${partes.map(traduzir).join(', ')} ${e} ${ultima}`;
  }
  let achado = /^(.+) · Nv\. (\d+)$/.exec(texto);
  if (achado) return `${traduzir(achado[1])} · ${nv} ${achado[2]}`;
  achado = /^Nível (\d+)(?: a (\d+))?$/.exec(texto);
  if (achado) return `${nivel} ${achado[1]}${achado[2] ? ` ${ate} ${achado[2]}` : ''}`;
  achado = /^Agência: (.+)$/.exec(texto);
  if (achado) return traduzir(achado[1]);
  achado = /^monstros em (.+)$/.exec(texto);
  if (achado) return `${monstrosEm} ${achado[1]}`;
  achado = /^(\d[\d.]*) (.+)$/.exec(texto);
  if (achado) return `${achado[1]} ${traduzir(achado[2])}`;
  achado = /^(.+) \(item\)$/.exec(texto);
  if (achado) return `${traduzir(achado[1])} ${item}`;
  achado = /^(.+?) \((.+)\)$/.exec(texto);
  if (achado) return `${traduzir(achado[1])} (${traduzir(achado[2])})`;
  achado = /^(.+) (\d+)º (?:piso|andar)$/.exec(texto);
  if (achado) {
    const andar = idioma === 'en' ? `${achado[2]}F` : `${achado[2]}.º piso`;
    return `${traduzir(achado[1])} ${andar}`;
  }
  return texto;
}

/** Traduz um dado do jogo, inclusive os compostos, como "30 Pesadelo Sombrio" ou "Rudus 3º andar". */
export function traduzirNome(texto: string): string {
  return traduzirPara(atual, texto);
}

/** Todas as versões de um nome, para a busca achar em qualquer idioma. */
export function nomeEmTodosOsIdiomas(texto: string): string {
  return [...new Set(IDIOMAS.map(({ valor }) => traduzirPara(valor, texto)))].join(' ');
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
