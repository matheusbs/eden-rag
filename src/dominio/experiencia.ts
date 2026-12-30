import type { Bonus, Marcacao, Missao } from './tipos';

export const SEM_BONUS: Bonus = {
  manualBase: 0,
  manualClasse: 0,
  servidor: 0,
  biscoiteira: false,
};

/** A Kafra dos Biscoitos dá 5% só na EXP de classe. */
const BONUS_DA_BISCOITEIRA = 5;

/** Os bônus se somam entre si: manual +100% e servidor +50% dão +150%. */
export function percentuaisDeBonus(bonus: Bonus): { base: number; classe: number } {
  return {
    base: bonus.servidor + bonus.manualBase,
    classe: bonus.servidor + bonus.manualClasse + (bonus.biscoiteira ? BONUS_DA_BISCOITEIRA : 0),
  };
}

export function calcularExp(
  missao: Pick<Missao, 'expBase' | 'expClasse'>,
  multiplicador: Marcacao,
  bonus: Bonus,
): { base: number; classe: number } {
  const percentuais = percentuaisDeBonus(bonus);
  const aplicar = (exp: number, percentual: number) =>
    Math.floor((exp * multiplicador * (100 + percentual)) / 100);
  return {
    base: aplicar(missao.expBase, percentuais.base),
    classe: aplicar(missao.expClasse, percentuais.classe),
  };
}

export interface Totais {
  base: number;
  classe: number;
  moedas: number;
  cumpridas: number;
}

export function somarMissoes(
  missoes: Missao[],
  marcacoes: Record<string, Marcacao>,
  bonus: Bonus,
): Totais {
  const totais: Totais = { base: 0, classe: 0, moedas: 0, cumpridas: 0 };
  for (const missao of missoes) {
    const marcacao = marcacoes[missao.id];
    if (!marcacao) continue;
    const exp = calcularExp(missao, marcacao, bonus);
    totais.base += exp.base;
    totais.classe += exp.classe;
    totais.moedas += missao.moedas;
    totais.cumpridas++;
  }
  return totais;
}
