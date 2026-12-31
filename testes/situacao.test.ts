import { GRUPOS, INSTANCIAS } from '../src/dados/catalogo';
import { SEM_BONUS } from '../src/dominio/experiencia';
import { descreverSituacao, resumirGrupo } from '../src/dominio/situacao';
import type { Instancia } from '../src/dominio/tipos';
import { AGORA, criarEstado } from './apoio';

const HORA = 3_600_000;
const FILTRO = '100-filtro-dos-sonhos';

describe('descreverSituacao', () => {
  const instancia: Instancia = { ...INSTANCIAS[0], nivel: 30, nivelMaximo: 60 };

  it.each([
    ['sem nível informado', 0, 'Disponível'],
    ['no nível mínimo', 30, 'Disponível'],
    ['no nível máximo', 60, 'Disponível'],
    ['um abaixo do mínimo', 29, 'A partir do nível 30'],
    ['um acima do máximo', 61, 'Só até o nível 60'],
  ])('%s', (_, nivel, esperado) => {
    expect(descreverSituacao(instancia, 0, nivel, AGORA)).toBe(esperado);
  });

  it('a espera vem antes do nível', () => {
    expect(descreverSituacao(instancia, AGORA + 2 * HORA, 29, AGORA)).toBe('Volta em 2h');
  });
});

describe('resumirGrupo', () => {
  const [nivel100] = GRUPOS.eden;

  it('conta o que foi feito, com o bônus e a EXP em dobro', () => {
    const estado = criarEstado({ marcacoes: { [FILTRO]: 2 } });
    expect(resumirGrupo(nivel100, estado, AGORA)).toBe('1 de 20 · 320.000 de EXP base');
    estado.bonus = { ...estado.bonus, eden: { ...SEM_BONUS, servidor: 50 } };
    expect(resumirGrupo(nivel100, estado, AGORA)).toBe('1 de 20 · 480.000 de EXP base');
  });

  it('o que saiu da lista só conta se já estava feito', () => {
    const semFazer = criarEstado({ foraDaLista: [FILTRO] });
    expect(resumirGrupo(nivel100, semFazer, AGORA)).toMatch(/^0 de 19/);
    const feita = criarEstado({ foraDaLista: [FILTRO], marcacoes: { [FILTRO]: 1 } });
    expect(resumirGrupo(nivel100, feita, AGORA)).toMatch(/^1 de 20/);
  });

  it('nas instâncias, mostra as disponíveis e as vezes registradas', () => {
    const [grupo] = GRUPOS.instancias;
    const { id } = grupo.itens[0];
    const registro = {
      vezes: 3,
      totalGanho: 0,
      ultimoGanho: 0,
      historico: [{ horario: AGORA, ganho: 0 }],
    };
    const antes = Number(/^\d+/.exec(resumirGrupo(grupo, criarEstado(), AGORA))?.[0]);
    expect(resumirGrupo(grupo, criarEstado({ registros: { [id]: registro } }), AGORA)).toBe(
      `${antes - 1} de ${grupo.itens.length} disponíveis · 3 registros`,
    );
  });
});
