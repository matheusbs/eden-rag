import { calcularRetorno, diaDoJogo, formatarRetorno } from '../src/dominio/tempo';
import type { Retorno } from '../src/dominio/tipos';
import { AGORA, horario } from './apoio';

describe('dia do jogo', () => {
  it('vira às 4h de Brasília, e não à meia-noite', () => {
    const dia30 = diaDoJogo(horario('2026-12-30T04:00'));
    expect(diaDoJogo(horario('2026-12-31T03:59'))).toBe(dia30);
    expect(diaDoJogo(horario('2026-12-31T04:00'))).toBe(dia30 + 1);
  });
});

describe('retorno das instâncias', () => {
  const retorno = (regra: Retorno, ultimo?: number, agora = AGORA) =>
    calcularRetorno({ retorno: regra }, ultimo, agora);

  it('está disponível quando nunca foi registrada', () => {
    expect(retorno({ tipo: 'diario' })).toBe(0);
    expect(retorno({ tipo: 'horas', quantidade: 12 })).toBe(0);
  });

  it.each<[string, Retorno, string]>([
    ['diária', { tipo: 'diario' }, '2026-12-31T04:00'],
    ['de 3 dias', { tipo: 'dias', quantidade: 3 }, '2027-01-02T04:00'],
    ['de 1 semana', { tipo: 'dias', quantidade: 7 }, '2027-01-06T04:00'],
    ['de 12 horas', { tipo: 'horas', quantidade: 12 }, '2026-12-31T03:00'],
    ['de quinta-feira', { tipo: 'diaDaSemana', dias: [4] }, '2026-12-31T04:00'],
    ['de sexta-feira', { tipo: 'diaDaSemana', dias: [5] }, '2027-01-01T04:00'],
  ])('%s volta no horário certo', (_, regra, esperado) => {
    expect(retorno(regra, AGORA)).toBe(horario(esperado));
  });

  it('fica disponível exatamente no horário da volta', () => {
    const volta = horario('2026-12-31T04:00');
    expect(retorno({ tipo: 'diario' }, AGORA, volta - 1)).toBe(volta);
    expect(retorno({ tipo: 'diario' }, AGORA, volta)).toBe(0);
  });

  it('registrada numa quinta, a de quinta só volta na semana seguinte', () => {
    const quinta = horario('2026-12-31T10:00');
    expect(retorno({ tipo: 'diaDaSemana', dias: [4] }, quinta, quinta)).toBe(
      horario('2027-01-07T04:00'),
    );
  });

  describe('no fim de semana', () => {
    const regra: Retorno = { tipo: 'fimDeSemana', dias: [6, 0] };

    it('fecha durante a semana, mesmo sem registro', () => {
      expect(retorno(regra)).toBe(horario('2027-01-02T04:00'));
    });

    it('abre no sábado e, depois de feita, volta no domingo e no outro sábado', () => {
      const sabado = horario('2027-01-02T05:00');
      const domingo = horario('2027-01-03T05:00');
      expect(retorno(regra, undefined, sabado)).toBe(0);
      expect(retorno(regra, sabado, sabado)).toBe(horario('2027-01-03T04:00'));
      expect(retorno(regra, domingo, domingo)).toBe(horario('2027-01-09T04:00'));
    });
  });
});

describe('formatarRetorno', () => {
  it.each([
    [1, 'em 1min'],
    [60, 'em 1h'],
    [135, 'em 2h 15min'],
    [23 * 60 + 59, 'em 23h 59min'],
  ])('%i minutos vira "%s"', (minutos, esperado) => {
    expect(formatarRetorno(AGORA + minutos * 60_000, AGORA)).toBe(esperado);
  });

  it('mostra a data a partir de um dia', () => {
    expect(formatarRetorno(AGORA + 24 * 3_600_000, AGORA)).toMatch(/^\S+ \d\d\/\d\d, \d\d:\d\d$/);
  });
});
