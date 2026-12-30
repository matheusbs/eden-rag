import type { Aba, Instancia, ItemDaLiga, Missao } from '../dominio/tipos';
import eden from './eden.json';
import evento from './evento.json';
import ilusao from './ilusao.json';
import instancias from './instancias.json';
import liga from './liga.json';
import limite from './limite.json';

export const MISSOES = {
  eden: eden as Missao[],
  limite: limite as Missao[],
  ilusao: ilusao as Missao[],
  evento: evento as Missao[],
};
export const TODAS_AS_MISSOES: Missao[] = Object.values(MISSOES).flat();
/** O evento é o único que não volta. */
export const MISSOES_QUE_VOLTAM: Missao[] = [...MISSOES.eden, ...MISSOES.limite, ...MISSOES.ilusao];
export const INSTANCIAS = instancias as Instancia[];
export const LIGA = liga as ItemDaLiga[];

export const IDS_DAS_SEMANAIS = MISSOES_QUE_VOLTAM.filter(({ semanal }) => semanal).map(
  ({ id }) => id,
);

export const ABAS: { id: Aba; nome: string; nomeCurto: string }[] = [
  { id: 'eden', nome: 'Grupo do Éden', nomeCurto: 'Éden' },
  { id: 'limite', nome: 'Além do Limite', nomeCurto: 'Limite' },
  { id: 'ilusao', nome: 'Cavernas Ilusionais', nomeCurto: 'Ilusionais' },
  { id: 'instancias', nome: 'Instâncias', nomeCurto: 'Instâncias' },
  { id: 'evento', nome: 'Evento de Evolução', nomeCurto: 'Evolução' },
];

export function itensDaAba(aba: Aba): (Missao | Instancia)[] {
  return aba === 'instancias' ? INSTANCIAS : MISSOES[aba];
}

export const MISSOES_DE_ACESSO: string[] = [
  ...new Set(
    [...INSTANCIAS, ...TODAS_AS_MISSOES].flatMap(({ acesso }) => (acesso ? [acesso] : [])),
  ),
];

/** Itens da Liga por instância, para não varrer a Liga inteira a cada linha. */
const ligaPorInstancia = new Map<string, ItemDaLiga[]>();
for (const item of LIGA) {
  for (const id of item.instancias) {
    ligaPorInstancia.set(id, [...(ligaPorInstancia.get(id) ?? []), item]);
  }
}

const SEM_LIGA: ItemDaLiga[] = [];

export function ligaDaInstancia(idDaInstancia: string): ItemDaLiga[] {
  return ligaPorInstancia.get(idDaInstancia) ?? SEM_LIGA;
}

export function cacadasDaInstancia(idDaInstancia: string): ItemDaLiga[] {
  return ligaDaInstancia(idDaInstancia).filter(({ placa }) => placa !== 'troca');
}

export function trocasDaInstancia(idDaInstancia: string): ItemDaLiga[] {
  return ligaDaInstancia(idDaInstancia).filter(({ placa }) => placa === 'troca');
}

export interface Grupo {
  id: string;
  aba: Aba;
  nome: string;
  itens: (Missao | Instancia)[];
}

function agrupar(aba: Aba): Grupo[] {
  const grupos = new Map<string, Grupo>();
  for (const item of itensDaAba(aba)) {
    const grupo = grupos.get(item.grupo);
    if (grupo) grupo.itens.push(item);
    else grupos.set(item.grupo, { id: item.grupo, aba, nome: item.nomeDoGrupo, itens: [item] });
  }
  return [...grupos.values()];
}

export const GRUPOS: Record<Aba, Grupo[]> = {
  eden: agrupar('eden'),
  limite: agrupar('limite'),
  ilusao: agrupar('ilusao'),
  evento: agrupar('evento'),
  instancias: agrupar('instancias'),
};
