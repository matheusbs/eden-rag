import { GRUPOS, INSTANCIAS, LIGA, TODAS_AS_MISSOES } from '../src/dados/catalogo';
import { indicarConteudo } from '../src/dominio/indicacao';
import { resumirLiga } from '../src/dominio/liga';
import { montarSecoes, SEM_FILTROS, type Filtros } from '../src/dominio/listagem';
import type { Estado } from '../src/dominio/tipos';
import { AGORA, criarEstado } from './apoio';

const personagem = (nivel: number, mudancas: Partial<Estado['personagem']> = {}) => ({
  personagem: {
    nivel,
    progresso: 0,
    classe: '',
    acessos: [],
    filtro: 'nivel' as const,
    ...mudancas,
  },
});

function listar(estado: Partial<Estado> = {}, filtros: Partial<Filtros> = {}) {
  return montarSecoes(criarEstado(estado), { ...SEM_FILTROS, ...filtros }, AGORA);
}
const nomes = (...parametros: Parameters<typeof listar>) =>
  listar(...parametros).flatMap(({ itens }) => itens.map(({ nome }) => nome));

describe('catálogo', () => {
  it('não repete identificadores', () => {
    const ids = [...TODAS_AS_MISSOES, ...INSTANCIAS, ...LIGA].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('a Liga só aponta para instâncias que existem', () => {
    const ids = new Set(INSTANCIAS.map(({ id }) => id));
    expect(LIGA.flatMap(({ instancias }) => instancias).filter((id) => !ids.has(id))).toEqual([]);
  });

  it('cada item está em exatamente um grupo', () => {
    const agrupados = Object.values(GRUPOS)
      .flat()
      .flatMap(({ itens }) => itens);
    expect(agrupados).toHaveLength(TODAS_AS_MISSOES.length + INSTANCIAS.length);
  });
});

describe('montarSecoes', () => {
  it('sem filtros mostra tudo, agrupado por nível', () => {
    expect(nomes()).toHaveLength(117);
    expect(listar()[0].grupo.nome).toBe('Nível 100');
  });

  it('busca por monstro sem acento e abre grupos recolhidos', () => {
    const secoes = listar({ gruposRecolhidos: ['n110'] }, { busca: 'MIMICO antigo' });
    expect(secoes).toHaveLength(1);
    expect(secoes[0]).toMatchObject({ aberta: true, data: [{ nome: 'Uma Caixa Viva' }] });
  });

  it('busca caracteres especiais como texto comum', () => {
    expect(nomes({}, { busca: '.*' })).toEqual([]);
    expect(nomes({}, { busca: '(item)' }).length).toBeGreaterThan(0);
  });

  it('grupo recolhido mantém os itens, mas não os desenha', () => {
    const [secao] = listar({ gruposRecolhidos: ['n100'] });
    expect(secao.data).toEqual([]);
    expect(secao.itens.length).toBeGreaterThan(0);
  });

  it('combina faixa, local e pendentes', () => {
    expect(
      nomes(
        { marcacoes: { '100-pobre-palhaco': 1 } },
        { faixa: '100', local: 'Glastheim', soPendentes: true },
      ),
    ).toHaveLength(8);
  });

  it('ordena por EXP sem alterar o catálogo', () => {
    const [secao] = listar({}, { ordem: 'exp' });
    const exps = secao.itens.map((item) => ('expBase' in item ? item.expBase : 0));
    expect(exps).toEqual([...exps].sort((a, b) => b - a));
    expect(listar()[0].itens[0].nome).toBe('Filtro dos Sonhos');
  });

  it('tira o que a pessoa não quer fazer', () => {
    expect(nomes({ foraDaLista: ['100-filtro-dos-sonhos'] })).not.toContain('Filtro dos Sonhos');
  });

  it('respeita o nível mínimo e o máximo', () => {
    const noNivel = (nivel: number) => nomes({ aba: 'instancias', ...personagem(nivel) });
    expect(noNivel(29)).toEqual([]);
    expect(noNivel(60)).toContain('Vila dos Porings');
    expect(noNivel(61)).not.toContain('Vila dos Porings');
    expect(noNivel(165)).toHaveLength(45);
  });

  it('o filtro com acesso libera pela missão marcada ou pela instância já feita', () => {
    const comAcesso = (mudancas: Partial<Estado>, acessos: string[] = []) =>
      nomes({
        aba: 'instancias',
        ...personagem(165, { filtro: 'nivelComAcesso', acessos }),
        ...mudancas,
      });
    expect(comAcesso({})).not.toContain('Memorial COR');
    expect(comAcesso({}, ['Ilusión'])).toContain('Memorial COR');
    expect(comAcesso({})).not.toContain('Glastheim Sombria');
    const registro = { vezes: 1, totalGanho: 0, ultimoGanho: 0, historico: [] };
    expect(comAcesso({ registros: { 'in-maldicao-de-glastheim': registro } })).toContain(
      'Glastheim Sombria',
    );
  });

  it('filtra instâncias por retorno, disponibilidade e placa', () => {
    const estado = { aba: 'instancias' as const };
    expect(nomes(estado, { retorno: 'dias' })).toHaveLength(10);
    expect(nomes(estado, { retorno: 'horas' })).toHaveLength(5);
    expect(nomes(estado, { retorno: 'semanal' })).toHaveLength(7);
    expect(nomes(estado, { liga: 'B' })).toHaveLength(10);
    expect(nomes(estado, { liga: 'pendente' })).toHaveLength(46);
    expect(nomes(estado, { soDisponiveis: true })).not.toContain('Cripta');
  });
});

describe('indicarConteudo', () => {
  it('pede o nível quando não foi informado', () => {
    expect(indicarConteudo(criarEstado(), AGORA)).toContain('Informe o nível');
  });

  it('avisa quando nada está liberado e o que abre depois', () => {
    const texto = indicarConteudo(criarEstado({ aba: 'limite', ...personagem(165) }), AGORA);
    expect(texto).toBe('Nada liberado no nível 165 ainda. No nível 175 abrem 7.');
  });

  it('só sugere missões com o acesso liberado', () => {
    const sugerir = (acessos: string[]) =>
      indicarConteudo(criarEstado(personagem(165, { acessos })), AGORA);
    expect(sugerir([])).toContain('Maior EXP pendente: Oeste de Juperos');
    expect(sugerir(['Legado do Sábio'])).toContain('Maior EXP pendente: Estufa de Pitayas');
  });

  it('sugere a instância que dá mais moedas na Liga', () => {
    const texto = indicarConteudo(criarEstado({ aba: 'instancias', ...personagem(165) }), AGORA);
    expect(texto).toContain('Sugestão: Túmulo do Monarca (30 moedas na Liga).');
  });

  it('no evento, mostra as Armas de Apoio da classe', () => {
    const estado = criarEstado({ aba: 'evento', ...personagem(150, { classe: 'Arcano' }) });
    expect(indicarConteudo(estado, AGORA)).toContain('Armas de Apoio de Arcano');
  });
});

it('resumirLiga separa o que foi feito hoje do total', () => {
  const ontem = AGORA - 24 * 3_600_000;
  const liga = {
    'lg-a-hospital-abandonado': { vezes: 2, horarios: [ontem, AGORA] },
    'lg-d-peca-intacta': { vezes: 1, horarios: [AGORA] },
  };
  expect(resumirLiga(liga, AGORA)).toEqual({
    cacadasHoje: 1,
    moedasHoje: 21,
    expHoje: 800_000,
    moedasNoTotal: 41,
  });
});
