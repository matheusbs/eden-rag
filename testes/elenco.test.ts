import {
  criarElenco,
  lerElencoSalvo,
  LIMITE_DE_PERSONAGENS,
  nomeDeExibicao,
  personagemAtivo,
  prepararParaSalvar,
  reduzirElenco,
  type AcaoDoElenco,
  type Elenco,
} from '../src/dominio/elenco';
import { AGORA, criarEstado, horario } from './apoio';

const FILTRO = '100-filtro-dos-sonhos';
const executar = (elenco: Elenco, acoes: AcaoDoElenco[], agora = AGORA) =>
  acoes.reduce((atual, acao) => reduzirElenco(atual, { ...acao, agora }), elenco);
const novo = () => criarElenco(criarEstado());
const estadoAtivo = (elenco: Elenco) => personagemAtivo(elenco).quadro.estado;

describe('personagens', () => {
  it('cada um tem as próprias marcações e o próprio desfazer', () => {
    const elenco = executar(novo(), [
      { tipo: 'marcar', ids: [FILTRO], cumprida: true },
      { tipo: 'criarPersonagem' },
      { tipo: 'desfazer' },
    ]);
    expect(estadoAtivo(elenco).marcacoes).toEqual({});
    const deVolta = executar(elenco, [{ tipo: 'trocarPersonagem', id: 'p1' }]);
    expect(estadoAtivo(deVolta).marcacoes).toEqual({ [FILTRO]: 1 });
    expect(estadoAtivo(executar(deVolta, [{ tipo: 'desfazer' }])).marcacoes).toEqual({});
  });

  it('a troca mantém a aba aberta', () => {
    const elenco = executar(novo(), [
      { tipo: 'criarPersonagem' },
      { tipo: 'mudarAba', aba: 'evento' },
      { tipo: 'trocarPersonagem', id: 'p1' },
    ]);
    expect(estadoAtivo(elenco).aba).toBe('evento');
  });

  it('as diárias de quem estava parado também zeram às 4h', () => {
    const elenco = executar(novo(), [
      { tipo: 'marcar', ids: [FILTRO], cumprida: true },
      { tipo: 'criarPersonagem' },
    ]);
    const amanha = executar(
      elenco,
      [{ tipo: 'trocarPersonagem', id: 'p1' }],
      horario('2026-12-31T04:00'),
    );
    expect(estadoAtivo(amanha).marcacoes).toEqual({});
  });

  it('resetar apaga só o personagem ativo', () => {
    const elenco = executar(novo(), [
      { tipo: 'marcar', ids: [FILTRO], cumprida: true },
      { tipo: 'criarPersonagem' },
      { tipo: 'resetarTudo' },
      { tipo: 'trocarPersonagem', id: 'p1' },
    ]);
    expect(estadoAtivo(elenco).marcacoes).toEqual({ [FILTRO]: 1 });
  });

  it('nunca exclui o último nem passa do limite', () => {
    const um = novo();
    expect(executar(um, [{ tipo: 'excluirPersonagem' }])).toBe(um);
    const cheio = executar(um, Array(30).fill({ tipo: 'criarPersonagem' }));
    expect(cheio.personagens).toHaveLength(LIMITE_DE_PERSONAGENS);
  });

  it('não repete o id de um excluído do meio', () => {
    const elenco = executar(novo(), [
      { tipo: 'criarPersonagem' },
      { tipo: 'criarPersonagem' },
      { tipo: 'trocarPersonagem', id: 'p2' },
      { tipo: 'excluirPersonagem' },
      { tipo: 'criarPersonagem' },
    ]);
    expect(elenco.personagens.map(({ id }) => id)).toEqual(['p1', 'p3', 'p4']);
    expect(elenco.ativo).toBe('p4');
  });

  it('ignora troca sem efeito e tique sem mudança', () => {
    const elenco = novo();
    expect(
      executar(elenco, [
        { tipo: 'trocarPersonagem', id: 'p1' },
        { tipo: 'trocarPersonagem', id: 'inexistente' },
        { tipo: 'tique' },
      ]),
    ).toBe(elenco);
  });

  it('mostra o nome, depois a classe e, sem nenhum dos dois, a posição', () => {
    const [vazio] = novo().personagens;
    expect(nomeDeExibicao(vazio, 0)).toBe('Personagem 1');
    const comClasse = executar(novo(), [{ tipo: 'mudarPersonagem', mudanca: { classe: 'Shura' } }]);
    expect(nomeDeExibicao(comClasse.personagens[0], 0)).toBe('Shura');
    const comNome = executar(comClasse, [{ tipo: 'renomearPersonagem', nome: 'x'.repeat(99) }]);
    expect(nomeDeExibicao(comNome.personagens[0], 0)).toBe('x'.repeat(24));
  });
});

describe('lerElencoSalvo', () => {
  it('recupera o que foi salvo', () => {
    const elenco = executar(novo(), [
      { tipo: 'marcar', ids: [FILTRO], cumprida: true },
      { tipo: 'criarPersonagem' },
      { tipo: 'renomearPersonagem', nome: 'Alt' },
    ]);
    const salvo = JSON.parse(JSON.stringify(prepararParaSalvar(elenco)));
    expect(prepararParaSalvar(lerElencoSalvo(salvo, AGORA))).toEqual(prepararParaSalvar(elenco));
  });

  it('traz o personagem único do formato antigo', () => {
    const elenco = lerElencoSalvo(criarEstado({ marcacoes: { [FILTRO]: 2 } }), AGORA);
    expect(elenco.personagens).toHaveLength(1);
    expect(estadoAtivo(elenco).marcacoes).toEqual({ [FILTRO]: 2 });
  });

  it.each([undefined, null, 'x', [], { personagens: [] }, { personagens: [null, 5, { id: 'x' }] }])(
    'usa um personagem vazio para %j',
    (valor) => {
      expect(prepararParaSalvar(lerElencoSalvo(valor, AGORA))).toEqual(prepararParaSalvar(novo()));
    },
  );

  it('descarta ids repetidos e corrige o ativo inexistente', () => {
    const elenco = lerElencoSalvo(
      {
        ativo: 'p9',
        personagens: [
          { id: 'p2', nome: 7 },
          { id: 'p2', nome: 'b' },
        ],
      },
      AGORA,
    );
    expect(elenco).toMatchObject({ ativo: 'p2', personagens: [{ id: 'p2', nome: '' }] });
  });
});
