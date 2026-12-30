import { createContext, useContext } from 'react';
import { useColorScheme, useWindowDimensions } from 'react-native';

const CLARO = {
  fundo: '#ffffff',
  texto: '#2a1a12',
  suave: '#6d574b',
  linha: '#e4d9d2',
  madeira: '#5d3520',
  textoNaMadeira: '#ffffff',
  suaveNaMadeira: '#f0ddd0',
  bordaNaMadeira: '#a08373',
  carimbo: '#c02a1c',
  marcado: '#fbeeec',
  ouro: '#ffd25e',
};

export type Cores = typeof CLARO;

const ESCURO: Cores = {
  ...CLARO,
  fundo: '#1b1310',
  texto: '#f3e9e2',
  suave: '#bba598',
  linha: '#3d2c24',
  madeira: '#3a2115',
  carimbo: '#ff7a68',
  marcado: '#33201b',
};

export function useCores(): Cores {
  return useColorScheme() === 'dark' ? ESCURO : CLARO;
}

const LARGURA_PARA_COLUNAS = 700;

const LARGURA_PARA_PAINEL = 1200;
export const LARGURA_DO_PAINEL = 400;

/** Verdadeiro para o que está dentro do painel lateral, que é estreito como um celular. */
export const DentroDoPainel = createContext(false);

/** Com espaço sobrando dos lados, o topo vira um painel e a lista ganha a altura toda. */
export function useTemPainel(): boolean {
  return useWindowDimensions().width >= LARGURA_PARA_PAINEL;
}

/** Em telas largas a lista vira tabela, com uma coluna para cada informação. */
export function useTelaLarga(): boolean {
  const { width } = useWindowDimensions();
  return !useContext(DentroDoPainel) && width >= LARGURA_PARA_COLUNAS;
}
