import { GRUPOS, MISSOES } from '../src/dados/catalogo';
import { SEM_BONUS } from '../src/dominio/experiencia';
import { criarQuadro } from '../src/dominio/redutor';
import { AGORA, criarEstado, executar, executarEmNovo, horario } from './apoio';

const ID_DA_MISSAO_SEMANAL = 'al-240-uma-peca-longa-semanal';
const FILTRO = '100-filtro-dos-sonhos';
const PALHACO = '100-pobre-palhaco';
const idsDoGrupo = (id: string) =>
  Object.values(GRUPOS)
    .flat()
    .find((grupo) => grupo.id === id)!
    .itens.map((item) => item.id);

describe('marcar missões', () => {
  it('marca, desmarca e desfaz', () => {
    const marcado = executarEmNovo([{ tipo: 'marcar', ids: [FILTRO, PALHACO], cumprida: true }]);
    expect(marcado.estado.marcacoes).toEqual({ [FILTRO]: 1, [PALHACO]: 1 });

    const desmarcado = executar(marcado, [{ tipo: 'marcar', ids: [FILTRO], cumprida: false }]);
    expect(desmarcado.estado.marcacoes).toEqual({ [PALHACO]: 1 });

    expect(executar(desmarcado, [{ tipo: 'desfazer' }]).estado.marcacoes).toEqual({
      [FILTRO]: 1,
      [PALHACO]: 1,
    });
  });

  it('marcar o grupo preserva a EXP em dobro de quem já tinha', () => {
    const { estado } = executarEmNovo([
      { tipo: 'alternarDobro', id: FILTRO },
      { tipo: 'marcar', ids: [FILTRO, PALHACO], cumprida: true },
    ]);
    expect(estado.marcacoes).toEqual({ [FILTRO]: 2, [PALHACO]: 1 });
  });

  it('não dobra missões sem Modo História', () => {
    const { estado } = executarEmNovo([{ tipo: 'alternarDobro', id: '130-usina-magica-i' }]);
    expect(estado.marcacoes).toEqual({});
  });

  it('desfazer numa aba não mexe nas outras', () => {
    const { estado } = executarEmNovo([
      { tipo: 'marcar', ids: [FILTRO], cumprida: true },
      { tipo: 'mudarAba', aba: 'evento' },
      { tipo: 'marcar', ids: ['ev-caca-1-10-fabre'], cumprida: true },
      { tipo: 'mudarAba', aba: 'eden' },
      { tipo: 'desfazer' },
    ]);
    expect(estado.marcacoes).toEqual({ 'ev-caca-1-10-fabre': 1 });
  });

  it('ignora ações sem efeito e desfazer sem histórico', () => {
    const quadro = criarQuadro(criarEstado());
    expect(executar(quadro, [{ tipo: 'tique' }, { tipo: 'desfazer' }])).toBe(quadro);
    expect(executar(quadro, [{ tipo: 'marcar', ids: [], cumprida: true }])).toBe(quadro);
  });
});

describe('virada do dia', () => {
  const EVENTO = 'ev-caca-1-10-fabre';
  const antes = executarEmNovo([
    { tipo: 'mudarPersonagem', mudanca: { nivel: 245 } },
    { tipo: 'marcar', ids: [FILTRO, EVENTO, ID_DA_MISSAO_SEMANAL], cumprida: true },
    { tipo: 'mudarBonus', aba: 'eden', mudanca: { manualBase: 100 } },
    { tipo: 'mudarBonus', aba: 'evento', mudanca: { manualBase: 50 } },
    { tipo: 'registrar', id: 'in-hospital-abandonado', ganho: 1 },
  ]);

  it('não muda nada às 3h59', () => {
    expect(executar(antes, [{ tipo: 'tique' }], horario('2026-12-31T03:59'))).toBe(antes);
  });

  it('às 4h zera só as diárias e os bônus delas', () => {
    const { estado } = executar(antes, [{ tipo: 'tique' }], horario('2026-12-31T04:00'));
    expect(estado.marcacoes).toEqual({ [EVENTO]: 1, [ID_DA_MISSAO_SEMANAL]: 1 });
    expect(estado.bonus.eden).toEqual(SEM_BONUS);
    expect(estado.bonus.evento.manualBase).toBe(50);
    expect(estado.personagem.nivel).toBe(245);
    expect(estado.registros['in-hospital-abandonado'].vezes).toBe(1);
  });

  it('a semanal zera 7 dias depois, mesmo que o app fique fechado', () => {
    const marcada = (dia: string) =>
      executar(antes, [{ tipo: 'tique' }], horario(dia)).estado.marcacoes[ID_DA_MISSAO_SEMANAL];
    expect(marcada('2027-01-06T03:59')).toBe(1);
    expect(marcada('2027-01-06T04:00')).toBeUndefined();
  });

  it('marcar logo depois da virada conta para o dia novo', () => {
    const { estado } = executar(
      antes,
      [{ tipo: 'marcar', ids: [PALHACO], cumprida: true }],
      horario('2026-12-31T04:00'),
    );
    expect(estado.marcacoes[PALHACO]).toBe(1);
    expect(estado.marcacoes[FILTRO]).toBeUndefined();
  });

  it('se o relógio estava adiantado, acerta o dia sem apagar as marcações', () => {
    const adiantado = criarQuadro(
      criarEstado({ marcacoes: { [FILTRO]: 1 }, diaAtual: criarEstado().diaAtual + 400 }),
    );
    const { estado } = executar(adiantado, [{ tipo: 'tique' }]);
    expect(estado.diaAtual).toBe(criarEstado().diaAtual);
    expect(estado.marcacoes).toEqual({ [FILTRO]: 1 });
  });
});

describe('grupos', () => {
  it('recolhe ao completar e reabre quando algo volta a ficar pendente', () => {
    const ids = idsDoGrupo('n100');
    const quase = executarEmNovo([{ tipo: 'marcar', ids: ids.slice(1), cumprida: true }]);
    expect(quase.estado.gruposRecolhidos).toEqual([]);

    const completo = executar(quase, [{ tipo: 'marcar', ids, cumprida: true }]);
    expect(completo.estado.gruposRecolhidos).toEqual(['n100']);

    const desfeito = executar(completo, [{ tipo: 'desfazer' }]);
    expect(desfeito.estado.gruposRecolhidos).toEqual([]);
  });

  it('respeita quem abre de novo um grupo completo', () => {
    const { estado } = executarEmNovo([
      { tipo: 'marcar', ids: idsDoGrupo('n100'), cumprida: true },
      { tipo: 'alternarGrupo', id: 'n100' },
      { tipo: 'tique' },
    ]);
    expect(estado.gruposRecolhidos).toEqual([]);
  });

  it('completa o grupo quando a última pendente sai da lista', () => {
    const [ultima, ...outras] = idsDoGrupo('n100');
    const { estado } = executarEmNovo([
      { tipo: 'marcar', ids: outras, cumprida: true },
      { tipo: 'tirarDaLista', ids: [ultima] },
    ]);
    expect(estado.gruposRecolhidos).toEqual(['n100']);
  });

  it('recolhe e expande todos os da aba aberta', () => {
    const recolhido = executarEmNovo([{ tipo: 'recolherTudo', recolher: true }]);
    expect(recolhido.estado.gruposRecolhidos).toHaveLength(GRUPOS.eden.length);
    expect(
      executar(recolhido, [{ tipo: 'recolherTudo', recolher: false }]).estado.gruposRecolhidos,
    ).toEqual([]);
  });
});

describe('não quero fazer', () => {
  it('tira, devolve e desfaz', () => {
    const fora = executarEmNovo([
      { tipo: 'tirarDaLista', ids: [FILTRO] },
      { tipo: 'tirarDaLista', ids: [FILTRO] },
      { tipo: 'tirarDaLista', ids: [PALHACO] },
    ]);
    expect(fora.estado.foraDaLista).toEqual([FILTRO, PALHACO]);
    const devolvido = executar(fora, [{ tipo: 'devolverParaLista', ids: [FILTRO, PALHACO] }]);
    expect(devolvido.estado.foraDaLista).toEqual([]);
    expect(executar(devolvido, [{ tipo: 'desfazer' }]).estado.foraDaLista).toEqual([
      FILTRO,
      PALHACO,
    ]);
  });
});

describe('personagem', () => {
  it('liga o filtro de nível na primeira vez e respeita a escolha depois', () => {
    const primeiro = executarEmNovo([{ tipo: 'mudarPersonagem', mudanca: { nivel: 100 } }]);
    expect(primeiro.estado.personagem.filtro).toBe('nivel');
    const depois = executar(primeiro, [
      { tipo: 'mudarPersonagem', mudanca: { filtro: 'tudo' } },
      { tipo: 'mudarPersonagem', mudanca: { nivel: 101 } },
    ]);
    expect(depois.estado.personagem.filtro).toBe('tudo');
  });

  it('não aceita nível nem bônus fora dos limites', () => {
    const { estado } = executarEmNovo([
      { tipo: 'mudarPersonagem', mudanca: { nivel: NaN } },
      { tipo: 'mudarBonus', aba: 'eden', mudanca: { servidor: 99_999, manualBase: -1 } },
    ]);
    expect(estado.personagem.nivel).toBe(0);
    expect(estado.bonus.eden).toMatchObject({ servidor: 1000, manualBase: 0 });
  });

  it('marca e desmarca missões de acesso', () => {
    const marcado = executarEmNovo([{ tipo: 'alternarAcesso', acesso: 'Terra Gloria' }]);
    expect(marcado.estado.personagem.acessos).toEqual(['Terra Gloria']);
    expect(
      executar(marcado, [{ tipo: 'alternarAcesso', acesso: 'Terra Gloria' }]).estado.personagem
        .acessos,
    ).toEqual([]);
  });
});

describe('instâncias e Liga', () => {
  const HOSPITAL = 'in-hospital-abandonado';
  const noFarm = { aba: 'instancias' as const };

  it('registra o ganho e soma a caçada da Liga uma vez por dia', () => {
    const { estado } = executarEmNovo(
      [
        { tipo: 'registrar', id: HOSPITAL, ganho: 2 },
        { tipo: 'registrar', id: HOSPITAL, ganho: 3 },
      ],
      noFarm,
    );
    expect(estado.registros[HOSPITAL]).toMatchObject({ vezes: 2, totalGanho: 5, ultimoGanho: 3 });
    expect(estado.liga['lg-a-hospital-abandonado'].vezes).toBe(1);
  });

  it('com duas caçadas possíveis, deixa a pessoa escolher', () => {
    const { estado, mensagem } = executarEmNovo(
      [{ tipo: 'registrar', id: 'in-ortus-aqua', ganho: 0 }],
      noFarm,
    );
    expect(estado.liga).toEqual({});
    expect(mensagem).toContain('Marque a missão da Liga');
  });

  it('abaixo do nível da difícil, soma a única que resta', () => {
    const { estado } = executarEmNovo(
      [
        { tipo: 'mudarPersonagem', mudanca: { nivel: 150 } },
        { tipo: 'registrar', id: 'in-ortus-aqua', ganho: 0 },
      ],
      noFarm,
    );
    expect(Object.keys(estado.liga)).toEqual(['lg-f-ortus-aqua']);
  });

  it('não soma a Liga com a opção desligada', () => {
    const { estado } = executarEmNovo(
      [{ tipo: 'alternarSomaDaLiga' }, { tipo: 'registrar', id: HOSPITAL, ganho: 0 }],
      noFarm,
    );
    expect(estado.liga).toEqual({});
  });

  it.each([NaN, -10, Infinity])('trata o ganho inválido %p como zero', (ganho) => {
    const { estado } = executarEmNovo([{ tipo: 'registrar', id: HOSPITAL, ganho }], noFarm);
    expect(estado.registros[HOSPITAL].totalGanho).toBe(0);
  });

  it('ignora instâncias, caçadas e registros que não existem', () => {
    const quadro = criarQuadro(criarEstado(noFarm));
    expect(
      executar(quadro, [
        { tipo: 'registrar', id: 'inexistente', ganho: 1 },
        { tipo: 'alternarCacada', id: 'inexistente' },
        { tipo: 'trocarItem', id: 'inexistente' },
        { tipo: 'apagarRegistro', id: HOSPITAL, horario: AGORA },
      ]),
    ).toBe(quadro);
  });

  it('apaga um registro e desconta o ganho', () => {
    const { estado } = executarEmNovo(
      [
        { tipo: 'registrar', id: HOSPITAL, ganho: 7 },
        { tipo: 'apagarRegistro', id: HOSPITAL, horario: AGORA },
      ],
      noFarm,
    );
    expect(estado.registros[HOSPITAL]).toMatchObject({ vezes: 0, totalGanho: 0, historico: [] });
  });

  it('a caçada liga e desliga no mesmo dia e volta a ficar pendente no outro', () => {
    const cacada = { tipo: 'alternarCacada', id: 'lg-b-sala-final' } as const;
    const feita = executarEmNovo([cacada], noFarm);
    expect(feita.estado.liga[cacada.id].vezes).toBe(1);
    expect(executar(feita, [cacada]).estado.liga).toEqual({});
    expect(
      executar(feita, [cacada], horario('2026-12-31T09:00')).estado.liga[cacada.id].vezes,
    ).toBe(2);
  });

  it('trocas podem se repetir e ser apagadas uma a uma', () => {
    const id = 'lg-d-peca-intacta';
    const duas = executarEmNovo(
      [
        { tipo: 'trocarItem', id },
        { tipo: 'trocarItem', id },
      ],
      noFarm,
    );
    expect(duas.estado.liga[id].vezes).toBe(2);
    expect(
      executar(duas, [{ tipo: 'apagarRegistroDaLiga', id, horario: AGORA }]).estado.liga[id].vezes,
    ).toBe(1);
  });

  it('limpar a aba apaga os registros, e desfazer traz de volta', () => {
    const registrado = executarEmNovo([{ tipo: 'registrar', id: HOSPITAL, ganho: 1 }], noFarm);
    const limpo = executar(registrado, [{ tipo: 'limparAba' }]);
    expect(limpo.estado.registros).toEqual({});
    expect(executar(limpo, [{ tipo: 'desfazer' }]).estado.registros).toEqual(
      registrado.estado.registros,
    );
  });
});

it('limpar uma aba de missões só desmarca as dela', () => {
  const todas = MISSOES.limite.map(({ id }) => id);
  const { estado } = executarEmNovo([
    { tipo: 'marcar', ids: [...todas, FILTRO], cumprida: true },
    { tipo: 'mudarAba', aba: 'limite' },
    { tipo: 'limparAba' },
  ]);
  expect(estado.marcacoes).toEqual({ [FILTRO]: 1 });
});

it('mudar de nível zera a porcentagem de EXP, mas mudar de classe não', () => {
  const quadro = executarEmNovo([
    { tipo: 'mudarPersonagem', mudanca: { nivel: 100, progresso: 40 } },
    { tipo: 'mudarPersonagem', mudanca: { classe: 'Arcano' } },
  ]);
  expect(quadro.estado.personagem.progresso).toBe(40);
  const subiu = executar(quadro, [{ tipo: 'mudarPersonagem', mudanca: { nivel: 101 } }]);
  expect(subiu.estado.personagem.progresso).toBe(0);
});

it('resetar tudo volta ao estado inicial em todas as abas, sem desfazer', () => {
  const { estado, desfazer } = executarEmNovo([
    { tipo: 'mudarPersonagem', mudanca: { nivel: 165, progresso: 40, classe: 'Arcano' } },
    { tipo: 'marcar', ids: [FILTRO, 'ev-caca-1-10-fabre'], cumprida: true },
    { tipo: 'mudarBonus', aba: 'evento', mudanca: { manualBase: 100 } },
    { tipo: 'tirarDaLista', ids: [PALHACO] },
    { tipo: 'registrar', id: 'in-hospital-abandonado', ganho: 1 },
    { tipo: 'mudarAba', aba: 'limite' },
    { tipo: 'resetarTudo' },
  ]);
  expect(estado).toEqual(criarEstado({ aba: 'limite' }));
  expect(Object.values(desfazer).flat()).toEqual([]);
});

describe('cavernas ilusionais', () => {
  const AGENCIA = 'il-lua-agencia';
  const PURIFICACAO = 'il-labirinto-purificacao-semanal';
  const marcadas = executarEmNovo([
    { tipo: 'mudarAba', aba: 'ilusao' },
    { tipo: 'mudarBonus', aba: 'ilusao', mudanca: { manualBase: 100 } },
    { tipo: 'marcar', ids: [AGENCIA, PURIFICACAO], cumprida: true },
  ]);

  it('às 4h zera as diárias e o bônus, mas a semanal fica 7 dias', () => {
    const amanha = executar(marcadas, [{ tipo: 'tique' }], horario('2026-12-31T04:00'));
    expect(amanha.estado.marcacoes).toEqual({ [PURIFICACAO]: 1 });
    expect(amanha.estado.bonus.ilusao).toEqual(SEM_BONUS);
    const depois = executar(marcadas, [{ tipo: 'tique' }], horario('2027-01-06T04:00'));
    expect(depois.estado.marcacoes).toEqual({});
    expect(depois.estado.diasDasSemanais).toEqual({});
  });

  it('cada semanal conta os próprios 7 dias', () => {
    const outra = executar(
      marcadas,
      [{ tipo: 'marcar', ids: [ID_DA_MISSAO_SEMANAL], cumprida: true }],
      horario('2027-01-02T10:00'),
    );
    const { estado } = executar(outra, [{ tipo: 'tique' }], horario('2027-01-06T04:00'));
    expect(estado.marcacoes).toEqual({ [ID_DA_MISSAO_SEMANAL]: 1 });
  });

  it('desfazer devolve o dia da semanal', () => {
    const { estado } = executar(marcadas, [
      { tipo: 'marcar', ids: [PURIFICACAO], cumprida: false },
      { tipo: 'desfazer' },
    ]);
    expect(estado.diasDasSemanais).toEqual(marcadas.estado.diasDasSemanais);
  });
});
