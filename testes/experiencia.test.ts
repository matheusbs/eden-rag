import { MISSOES } from '../src/dados/catalogo';
import { calcularExp, SEM_BONUS, somarMissoes } from '../src/dominio/experiencia';
import { contar, formatarNumero, normalizar } from '../src/dominio/texto';
import type { AbaDeMissao, Marcacao } from '../src/dominio/tipos';

const missao = { expBase: 160_000, expClasse: 100_000 };

describe('calcularExp', () => {
  it('sem bônus, dá a EXP da missão', () => {
    expect(calcularExp(missao, 1, SEM_BONUS)).toEqual({ base: 160_000, classe: 100_000 });
  });

  it('soma os bônus entre si em vez de multiplicar', () => {
    const bonus = { manualBase: 100, manualClasse: 50, servidor: 50, biscoiteira: true };
    expect(calcularExp(missao, 1, bonus)).toEqual({ base: 400_000, classe: 205_000 });
  });

  it('dobra antes de aplicar os bônus', () => {
    expect(calcularExp(missao, 2, { ...SEM_BONUS, manualBase: 200 }).base).toBe(960_000);
  });

  it('arredonda para baixo', () => {
    expect(calcularExp({ expBase: 3, expClasse: 1 }, 1, { ...SEM_BONUS, servidor: 50 })).toEqual({
      base: 4,
      classe: 1,
    });
  });
});

describe('somarMissoes', () => {
  it('é zero sem marcações', () => {
    expect(somarMissoes(MISSOES.eden, {}, SEM_BONUS)).toEqual({
      base: 0,
      classe: 0,
      moedas: 0,
      cumpridas: 0,
    });
  });

  // Totais conferidos com as tabelas do bROWiki.
  it.each<[AbaDeMissao, number, number, number, number]>([
    ['eden', 117, 779_321_682, 591_022_490, 177],
    ['ilusao', 46, 322_052_550, 228_951_195, 34],
    ['limite', 42, 3_576_457_875, 2_497_842_091, 0],
    ['evento', 35, 3_476_061_853, 338_015, 37],
  ])('com tudo marcado, %s bate com o wiki', (aba, cumpridas, base, classe, moedas) => {
    const tudo = Object.fromEntries(MISSOES[aba].map(({ id }) => [id, 1 as Marcacao]));
    expect(somarMissoes(MISSOES[aba], tudo, SEM_BONUS)).toEqual({
      cumpridas,
      base,
      classe,
      moedas,
    });
  });
});

describe('texto', () => {
  it('separa os milhares com ponto', () => {
    expect([0, 999, 1000, 2_247_522_000].map(formatarNumero)).toEqual([
      '0',
      '999',
      '1.000',
      '2.247.522.000',
    ]);
  });

  it('usa o singular só para 1', () => {
    expect([0, 1, 2].map((n) => contar(n, 'moeda', 'moedas'))).toEqual([
      '0 moedas',
      '1 moeda',
      '2 moedas',
    ]);
  });

  it('ignora acentos, maiúsculas e espaços nas pontas', () => {
    expect(normalizar('  Glastheim É AÇÃO ')).toBe('glastheim e acao');
  });
});
