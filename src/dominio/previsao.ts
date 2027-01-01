import { LIGA, MISSOES } from '../dados/catalogo';
import { calcularExp } from './experiencia';
import { preverNivel, type PrevisaoDeNivel } from './niveis';
import { diaDoJogo } from './tempo';
import type { AbaDeMissao, Estado } from './tipos';

export interface PrevisaoGeral {
  /** EXP de base de tudo que foi marcado, com os bônus. */
  exp: number;
  /** Em quantas listas há algo marcado. */
  listas: number;
  /** Nula sem o nível informado ou fora da tabela. */
  previsao: PrevisaoDeNivel | null;
}

/**
 * Junta o que foi marcado hoje em todas as listas, com a Liga.
 * O que ficou marcado de outros dias já está no nível que a pessoa informou.
 */
export function preverComTudo(estado: Estado, agora: number): PrevisaoGeral {
  const { marcacoes, bonus, liga, personagem } = estado;
  const jaContadas = new Set(estado.jaContadas);
  const hoje = diaDoJogo(agora);
  const daLiga = LIGA.flatMap(({ id, exp }) => {
    const vezes = (liga[id]?.horarios ?? []).filter((h) => diaDoJogo(h) === hoje).length;
    const ganho = calcularExp({ expBase: exp, expClasse: 0 }, 1, bonus).base;
    return ganho ? Array.from({ length: vezes }, () => ganho) : [];
  });
  const porLista = [
    ...(Object.keys(MISSOES) as AbaDeMissao[]).map((aba) =>
      MISSOES[aba].flatMap((missao) => {
        const marcacao = marcacoes[missao.id];
        if (!marcacao || !missao.expBase || jaContadas.has(missao.id)) return [];
        return [calcularExp(missao, marcacao, bonus).base];
      }),
    ),
    daLiga,
  ];
  const ganhos = porLista.flat();
  return {
    exp: ganhos.reduce((soma, ganho) => soma + ganho, 0),
    listas: porLista.filter(({ length }) => length).length,
    previsao: preverNivel(personagem, ganhos),
  };
}
