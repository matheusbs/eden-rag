import { INSTANCIAS } from '../dados/catalogo';
import type { Estado, Instancia, Missao } from './tipos';

type ComRequisitos = Pick<Missao | Instancia, 'nivel'> & { nivelMaximo?: number; acesso?: string };

const idPorNomeDaInstancia = new Map(INSTANCIAS.map(({ nome, id }) => [nome, id]));

/** Sem nível informado (0), tudo é permitido. */
export function nivelPermite(item: ComRequisitos, nivelDoPersonagem: number): boolean {
  if (!nivelDoPersonagem) return true;
  return (
    nivelDoPersonagem >= item.nivel &&
    (!item.nivelMaximo || nivelDoPersonagem <= item.nivelMaximo)
  );
}

/** O acesso vale se foi marcado ou se é outra instância que já tem registro. */
export function acessoLiberado(
  { acesso }: ComRequisitos,
  { personagem, registros }: Pick<Estado, 'personagem' | 'registros'>,
): boolean {
  if (!acesso || personagem.acessos.includes(acesso)) return true;
  const idDaInstancia = idPorNomeDaInstancia.get(acesso);
  return !!idDaInstancia && !!registros[idDaInstancia]?.vezes;
}

export function combinaComPersonagem(
  item: ComRequisitos,
  estado: Pick<Estado, 'personagem' | 'registros'>,
): boolean {
  const { nivel, filtro } = estado.personagem;
  if (!nivel || filtro === 'tudo') return true;
  if (!nivelPermite(item, nivel)) return false;
  return filtro === 'nivel' || acessoLiberado(item, estado);
}

/** Quantos itens o nível libera e o que abre em seguida. */
export function resumirLiberados(itens: ComRequisitos[], nivel: number) {
  const niveisSeguintes = itens.map((item) => item.nivel).filter((n) => n > nivel);
  const proximoNivel = niveisSeguintes.length ? Math.min(...niveisSeguintes) : undefined;
  return {
    liberados: itens.filter((item) => nivelPermite(item, nivel)).length,
    proximoNivel,
    abremNoProximo: niveisSeguintes.filter((n) => n === proximoNivel).length,
  };
}
