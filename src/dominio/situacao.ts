import { t } from '../idioma/idioma';
import type { Grupo } from '../dados/catalogo';
import { NIVEL_MAXIMO } from './estado';
import { somarMissoes } from './experiencia';
import { ehInstancia, estaDisponivel } from './listagem';
import { nivelPermite } from './requisitos';
import { formatarRetorno } from './tempo';
import { formatarNumero } from './texto';
import type { Estado, Instancia, Missao } from './tipos';

/** Se dá para fazer a instância agora e, se não, o que falta. `volta` é 0 quando não há espera. */
export function descreverSituacao(
  instancia: Instancia,
  volta: number,
  nivel: number,
  agora: number,
): string {
  if (volta) return t('Volta {0}', formatarRetorno(volta, agora));
  if (nivelPermite(instancia, nivel)) return t('Disponível');
  return nivel < instancia.nivel
    ? t('A partir do nível {0}', instancia.nivel)
    : t('Só até o nível {0}', instancia.nivelMaximo ?? NIVEL_MAXIMO);
}

/** O que já foi feito do grupo inteiro, sem contar os filtros. */
export function resumirGrupo({ aba, itens }: Grupo, estado: Estado, agora: number): string {
  // Uma missão já feita continua contando mesmo depois de sair da lista.
  const considerados = itens.filter(
    ({ id }) => !estado.foraDaLista.includes(id) || estado.marcacoes[id],
  );
  if (aba === 'instancias') {
    const instancias = considerados.filter(ehInstancia);
    const disponiveis = instancias.filter((i) => estaDisponivel(i, estado, agora)).length;
    const vezes = itens.reduce((soma, { id }) => soma + (estado.registros[id]?.vezes ?? 0), 0);
    return t(
      '{0} de {1} disponíveis · {2} registros',
      disponiveis,
      instancias.length,
      formatarNumero(vezes),
    );
  }
  const missoes = itens as Missao[];
  const { cumpridas, base } = somarMissoes(missoes, estado.marcacoes, estado.bonus[aba]);
  const progresso = t('{0} de {1}', cumpridas, considerados.length);
  return missoes.some(({ expBase }) => expBase)
    ? t('{0} · {1} de EXP base', progresso, formatarNumero(base))
    : progresso;
}
