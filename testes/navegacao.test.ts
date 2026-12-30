import { GRUPOS, TODAS_AS_MISSOES } from '../src/dados/catalogo';
import { AGENTE_JOEL, ENTRADAS } from '../src/dados/entradas';
import { comandoDeNavegacao } from '../src/dominio/navegacao';

it('monta o comando no formato do jogo', () => {
  expect(comandoDeNavegacao('yuno_fild03 40, 150')).toBe('/navi yuno_fild03 40/150');
});

it.each(['', 'prontera', 'prontera 10', 'prontera a, b'])(
  'não inventa comando para "%s"',
  (posicao) => {
    expect(comandoDeNavegacao(posicao)).toBeNull();
  },
);

it('toda posição do catálogo vira um comando', () => {
  const semComando = TODAS_AS_MISSOES.filter(
    ({ posicao }) => posicao && !comandoDeNavegacao(posicao),
  );
  expect(semComando).toEqual([]);
});

it('toda caverna ilusional tem uma entrada com /navi', () => {
  expect(GRUPOS.ilusao.map(({ id }) => id).filter((id) => !ENTRADAS[id])).toEqual([]);
  const posicoes = [AGENTE_JOEL, ...Object.values(ENTRADAS)].map(({ posicao }) => posicao);
  expect(posicoes.filter((posicao) => !comandoDeNavegacao(posicao))).toEqual([]);
});
