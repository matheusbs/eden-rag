import { LIGA } from '../src/dados/catalogo';
import { preverComTudo } from '../src/dominio/previsao';
import { AGORA, executar, executarEmNovo, horario } from './apoio';

const MINA = '130-profundezas-da-mina';
const AGENCIA = 'il-mar-agencia';
const EVENTO = 'ev-marcos-130-completar-ep-17-1';
const MANHA_SEGUINTE = horario('2026-12-31T10:00');

const marcado = executarEmNovo([
  { tipo: 'mudarPersonagem', mudanca: { nivel: 180 } },
  { tipo: 'mudarBonus', mudanca: { manualBase: 200, servidor: 300 } },
  { tipo: 'marcar', ids: [MINA], cumprida: true },
  { tipo: 'mudarAba', aba: 'ilusao' },
  { tipo: 'marcar', ids: [AGENCIA], cumprida: true },
]);

describe('preverComTudo', () => {
  it('soma as marcadas de listas diferentes com o mesmo bônus', () => {
    const { exp, listas, previsao } = preverComTudo(marcado.estado, AGORA);
    expect(exp).toBe((93_011_586 + 65_000_000) * 6);
    expect(listas).toBe(2);
    // 948.069.516: 371.309.911 (181) + 382.449.208 (182) + 194.310.397 de 393.922.684.
    expect(previsao?.somada).toEqual({ nivel: 182, porcentagem: 49 });
  });

  it('dá o mesmo resultado em qualquer aba aberta', () => {
    const esperado = preverComTudo(marcado.estado, AGORA);
    for (const aba of ['eden', 'limite', 'evento', 'instancias'] as const) {
      const { estado } = executar(marcado, [{ tipo: 'mudarAba', aba }]);
      expect(preverComTudo(estado, AGORA)).toEqual(esperado);
    }
  });

  it('inclui a Liga feita hoje, mas não a de ontem', () => {
    const cacada = LIGA.find(({ exp }) => exp > 0)!;
    const { estado } = executarEmNovo([{ tipo: 'alternarCacada', id: cacada.id }]);
    expect(preverComTudo(estado, AGORA)).toMatchObject({ exp: cacada.exp, listas: 1 });
    expect(preverComTudo(estado, MANHA_SEGUINTE).exp).toBe(0);
  });

  it('o evento marcado em outro dia não soma de novo, a não ser que seja remarcado', () => {
    const ontem = executarEmNovo([{ tipo: 'marcar', ids: [EVENTO], cumprida: true }]);
    expect(preverComTudo(ontem.estado, AGORA).exp).toBe(8_056_742);
    const hoje = executar(ontem, [{ tipo: 'tique' }], MANHA_SEGUINTE);
    expect(hoje.estado.marcacoes).toEqual({ [EVENTO]: 1 });
    expect(preverComTudo(hoje.estado, MANHA_SEGUINTE).exp).toBe(0);
    const remarcado = executar(
      hoje,
      [
        { tipo: 'marcar', ids: [EVENTO], cumprida: false },
        { tipo: 'marcar', ids: [EVENTO], cumprida: true },
      ],
      MANHA_SEGUINTE,
    );
    expect(preverComTudo(remarcado.estado, MANHA_SEGUINTE).exp).toBe(8_056_742);
  });
});
