import { TODAS_AS_MISSOES } from '../src/dados/catalogo';
import { comandoDeNavegacao } from '../src/dominio/navegacao';

it('monta o comando no formato do jogo', () => {
  expect(comandoDeNavegacao('yuno_fild03 40, 150')).toBe('/navi yuno_fild03 40/150');
});

it.each(['', 'prontera', 'prontera 10', 'prontera a, b'])('não inventa comando para "%s"', (posicao) => {
  expect(comandoDeNavegacao(posicao)).toBeNull();
});

it('toda posição do catálogo vira um comando', () => {
  const semComando = TODAS_AS_MISSOES.filter(
    ({ posicao }) => posicao && !comandoDeNavegacao(posicao),
  );
  expect(semComando).toEqual([]);
});
