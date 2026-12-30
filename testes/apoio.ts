import { criarEstadoInicial } from '../src/dominio/estado';
import { criarQuadro, reduzir, type Acao, type Quadro } from '../src/dominio/redutor';
import type { Estado } from '../src/dominio/tipos';

/** Horário de Brasília, como "2026-12-30T15:00". */
export const horario = (texto: string) => Date.parse(`${texto}:00-03:00`);

/** Uma quarta-feira. */
export const AGORA = horario('2026-12-30T15:00');

export function criarEstado(mudancas: Partial<Estado> = {}): Estado {
  return { ...criarEstadoInicial(AGORA), ...mudancas };
}

export function executar(quadro: Quadro, acoes: Acao[], agora = AGORA): Quadro {
  return acoes.reduce((atual, acao) => reduzir(atual, { ...acao, agora }), quadro);
}

export function executarEmNovo(acoes: Acao[], mudancas: Partial<Estado> = {}): Quadro {
  return executar(criarQuadro(criarEstado(mudancas)), acoes);
}
