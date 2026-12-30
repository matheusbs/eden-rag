import { createContext, useContext } from 'react';
import { Platform, useColorScheme, useWindowDimensions } from 'react-native';

/** Manhã de neblina. As transparências deixam a paisagem aparecer. */
const CLARO = {
  texto: '#112b35',
  suave: '#324c57',
  /** Divisórias entre linhas. */
  linha: '#112b3526',
  /** Contorno de botões e campos. */
  borda: '#112b3552',
  /** Aresta iluminada dos vidros. */
  brilho: '#ffffffd9',
  vidro: '#f7fbfcb8',
  vidroForte: '#e6f0f3fa',
  campo: '#ffffff8c',
  opaco: '#f4f9fa',
  acento: '#124d5e',
  sobreAcento: '#ffffff',
  acentoLeve: '#124d5e1f',
  ouro: '#7a4f00',
  perigo: '#a11f2d',
};

export type Cores = typeof CLARO;

/** Noite de aurora. */
const ESCURO: Cores = {
  texto: '#eff7f6',
  suave: '#bfd1d5',
  linha: '#ffffff21',
  borda: '#ffffff4d',
  brilho: '#ffffff45',
  vidro: '#0b2030b8',
  vidroForte: '#17394afa',
  campo: '#ffffff14',
  opaco: '#14303e',
  acento: '#98e2ca',
  sobreAcento: '#0b2a2e',
  acentoLeve: '#98e2ca29',
  ouro: '#f5d487',
  perigo: '#ffa79e',
};

/** Escurece a tela atrás do que abre por cima dela. */
export const CORTINA = '#07161fb3';

/** Cantos quase retos, iguais em toda a interface. */
export const RAIO = 3;

const comReserva = (familia: string) =>
  Platform.OS === 'web' ? `${familia}, system-ui, sans-serif` : familia;
export const FONTES = {
  texto: comReserva('Commissioner_400Regular'),
  forte: comReserva('Commissioner_600SemiBold'),
  /** Os zeros dela parecem a letra O: use só em títulos sem números. */
  titulo: comReserva('Marcellus_400Regular'),
};

export function useCores(): Cores {
  return useColorScheme() === 'dark' ? ESCURO : CLARO;
}

const LARGURA_PARA_COLUNAS = 700;

const LARGURA_PARA_PAINEL = 1200;
export const LARGURA_DO_PAINEL = 400;

/** Verdadeiro para o que está dentro do painel lateral, que é estreito como um celular. */
export const DentroDoPainel = createContext(false);

/** No painel, usado com mouse, os controles podem ser mais baixos do que para o dedo. */
export function useAlturaDoControle(): number {
  return useContext(DentroDoPainel) ? 36 : 40;
}

/** Com espaço sobrando dos lados, o topo vira um painel e a lista ganha a altura toda. */
export function useTemPainel(): boolean {
  return useWindowDimensions().width >= LARGURA_PARA_PAINEL;
}

/** Em telas largas a lista vira tabela, com uma coluna para cada informação. */
export function useTelaLarga(): boolean {
  const { width } = useWindowDimensions();
  return !useContext(DentroDoPainel) && width >= LARGURA_PARA_COLUNAS;
}
