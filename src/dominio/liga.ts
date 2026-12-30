import { cacadasDaInstancia, LIGA } from '../dados/catalogo';
import { diaDoJogo } from './tempo';
import type { Estado, ItemDaLiga, Placa } from './tipos';

export const NOMES_DAS_PLACAS: Record<Placa, string> = {
  A: 'Liga A',
  B: 'Liga B',
  C: 'Liga C',
  facil: 'Liga Fácil',
  dificil: 'Liga Difícil',
  troca: 'Troca',
};

export const TOTAL_DE_CACADAS = LIGA.filter(({ placa }) => placa !== 'troca').length;

export function feitaHoje(
  { id }: Pick<ItemDaLiga, 'id'>,
  liga: Estado['liga'],
  agora: number,
): boolean {
  const ultimo = liga[id]?.horarios.at(-1);
  return ultimo !== undefined && diaDoJogo(ultimo) === diaDoJogo(agora);
}

/** Caçadas da instância que o nível permite e que ainda não foram feitas hoje. */
export function cacadasPendentes(
  idDaInstancia: string,
  { liga, personagem }: Pick<Estado, 'liga' | 'personagem'>,
  agora: number,
): ItemDaLiga[] {
  return cacadasDaInstancia(idDaInstancia).filter(
    (item) =>
      (!personagem.nivel || personagem.nivel >= item.nivelMinimo) && !feitaHoje(item, liga, agora),
  );
}

export function resumirLiga(liga: Estado['liga'], agora: number) {
  const hoje = diaDoJogo(agora);
  const resumo = { cacadasHoje: 0, moedasHoje: 0, expHoje: 0, moedasNoTotal: 0 };
  for (const item of LIGA) {
    const registro = liga[item.id];
    if (!registro) continue;
    const vezesHoje = registro.horarios.filter((horario) => diaDoJogo(horario) === hoje).length;
    resumo.moedasNoTotal += registro.vezes * item.moedas;
    resumo.moedasHoje += vezesHoje * item.moedas;
    resumo.expHoje += vezesHoje * item.exp;
    if (vezesHoje && item.placa !== 'troca') resumo.cacadasHoje++;
  }
  return resumo;
}
