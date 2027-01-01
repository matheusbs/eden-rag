import { LIGA } from '../src/dados/catalogo';
import { lerEstadoSalvo, lerInteiro } from '../src/dominio/estado';
import { AGORA, criarEstado } from './apoio';

const ler = (valor: unknown) => lerEstadoSalvo(valor, AGORA);

describe('lerEstadoSalvo', () => {
  it.each([undefined, null, '', 'texto', 42, [], {}])('usa o estado inicial para %p', (valor) => {
    expect(ler(valor)).toEqual(criarEstado());
  });

  it('recupera um estado válido sem perder nada', () => {
    const estado = criarEstado({
      aba: 'instancias',
      marcacoes: { '100-filtro-dos-sonhos': 2 },
      personagem: {
        nivel: 165,
        progresso: 42,
        classe: 'Arcano',
        acessos: ['Ilusión'],
        filtro: 'nivel',
      },
      foraDaLista: ['100-pobre-palhaco'],
      gruposRecolhidos: ['n100'],
      registros: {
        'in-cripta': {
          vezes: 2,
          totalGanho: 9,
          ultimoGanho: 3,
          historico: [{ horario: AGORA, ganho: 3 }],
        },
      },
      liga: { [LIGA[0].id]: { vezes: 1, horarios: [AGORA] } },
      somarLigaAoRegistrar: false,
    });
    expect(ler(JSON.parse(JSON.stringify(estado)))).toEqual(estado);
  });

  it('descarta identificadores e valores desconhecidos', () => {
    const estado = ler({
      aba: 'constructor',
      marcacoes: { inexistente: 1, '100-filtro-dos-sonhos': 7, '100-pobre-palhaco': 1 },
      personagem: { nivel: 100, classe: 'constructor', acessos: 'Terra Gloria', filtro: 'x' },
      foraDaLista: ['inexistente', 5],
      gruposRecolhidos: 'n100',
    });
    expect(estado.aba).toBe('eden');
    expect(estado.marcacoes).toEqual({ '100-pobre-palhaco': 1 });
    expect(estado.personagem).toEqual({
      nivel: 100,
      progresso: 0,
      classe: '',
      acessos: [],
      filtro: 'tudo',
    });
    expect(estado.foraDaLista).toEqual([]);
    expect(estado.gruposRecolhidos).toEqual([]);
  });

  it('não deixa dados salvos contaminarem o protótipo dos objetos', () => {
    ler(JSON.parse('{"marcacoes":{"__proto__":{"invadido":1}},"liga":{"__proto__":{"vezes":1}}}'));
    expect(({} as Record<string, unknown>).invadido).toBeUndefined();
  });

  it.each([
    [-5, 0],
    [999, 275],
    [165.9, 165],
    ['120', 120],
    ['abc', 0],
    [Infinity, 0],
    [null, 0],
    [{}, 0],
  ])('limita o nível %p a %p', (nivel, esperado) => {
    expect(ler({ personagem: { nivel } }).personagem.nivel).toBe(esperado);
  });

  it('guarda só os 50 registros mais recentes', () => {
    const historico = Array.from({ length: 80 }, (_, i) => ({ horario: i + 1, ganho: 0 }));
    const { registros } = ler({ registros: { 'in-cripta': { vezes: 80, historico } } });
    expect(registros['in-cripta'].historico).toHaveLength(50);
    expect(registros['in-cripta'].historico.at(-1)?.horario).toBe(80);
    expect(registros['in-cripta'].vezes).toBe(80);
  });
});

it('traz o dia da semanal do formato antigo, de quando só havia uma', () => {
  const id = 'al-240-uma-peca-longa-semanal';
  const { diaAtual } = criarEstado();
  const antigo = { marcacoes: { [id]: 1 }, diaDaSemanal: diaAtual - 3, diaAtual };
  expect(ler(antigo).diasDasSemanais).toEqual({ [id]: diaAtual - 3 });
  expect(ler({ ...antigo, marcacoes: {} }).diasDasSemanais).toEqual({});
});

describe('lerInteiro', () => {
  it.each([
    ['nulo', null, 0],
    ['ausente', undefined, 0],
    ['texto vazio', '', 0],
    ['texto qualquer', 'abc', 0],
    ['lista', [5], 0],
    ['infinito', Infinity, 0],
    ['NaN', NaN, 0],
    ['negativo', -3, 0],
    ['texto com número', '42', 42],
    ['quebrado', 9.99, 9],
    ['no limite', 100, 100],
    ['acima do limite', 101, 100],
  ])('%s', (_, valor, esperado) => {
    expect(lerInteiro(valor, 100)).toBe(esperado);
  });
});

describe('formatos antigos', () => {
  const bonus = { manualBase: 200, manualClasse: 0, servidor: 300, biscoiteira: false };

  it('do bônus por lista, fica o maior', () => {
    const antigo = { eden: { servidor: 50 }, ilusao: bonus, evento: 'x' };
    expect(ler({ bonus: antigo }).bonus).toEqual(bonus);
    expect(ler({ bonus }).bonus).toEqual(bonus);
  });

  it('o que já estava marcado no evento não soma de novo no nível', () => {
    const marcacoes = { 'ev-caca-1-10-fabre': 1, '100-filtro-dos-sonhos': 1 };
    expect(ler({ marcacoes }).jaContadas).toEqual(['ev-caca-1-10-fabre']);
    expect(ler({ marcacoes, jaContadas: [] }).jaContadas).toEqual([]);
  });
});
