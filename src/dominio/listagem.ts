import { GRUPOS, LIGA, ligaDaInstancia, type Grupo } from '../dados/catalogo';
import { idiomaAtual, nomeEmTodosOsIdiomas, traduzirNome } from '../idioma/idioma';
import { cacadasPendentes } from './liga';
import { combinaComPersonagem, nivelPermite } from './requisitos';
import { calcularRetorno } from './tempo';
import { normalizar } from './texto';
import type { Estado, Instancia, Missao, Placa } from './tipos';

export type Ordem = 'padrao' | 'exp' | 'nome' | 'local' | 'npc';
export type FiltroDaLiga = '' | 'pendente' | Placa;
export type FiltroDeRetorno = '' | 'diario' | 'dias' | 'semanal' | 'horas';

export interface Filtros {
  busca: string;
  faixa: string;
  local: string;
  soPendentes: boolean;
  ordem: Ordem;
  retorno: FiltroDeRetorno;
  liga: FiltroDaLiga;
  soDisponiveis: boolean;
}

export const SEM_FILTROS: Filtros = {
  busca: '',
  faixa: '',
  local: '',
  soPendentes: false,
  ordem: 'padrao',
  retorno: '',
  liga: '',
  soDisponiveis: false,
};

/** Quantos filtros estão valendo, sem contar a busca, que fica sempre à vista. */
export function contarFiltros(filtros: Filtros): number {
  const chaves = Object.keys(SEM_FILTROS) as (keyof Filtros)[];
  return chaves.filter((chave) => chave !== 'busca' && filtros[chave] !== SEM_FILTROS[chave])
    .length;
}

export function ehInstancia(item: Missao | Instancia): item is Instancia {
  return 'retorno' in item;
}

const textosDeBusca = new Map<string, string>();

/** Texto pesquisável de um item nos três idiomas, montado só na primeira busca. */
function textoDeBusca(item: Missao | Instancia): string {
  const pronto = textosDeBusca.get(item.id);
  if (pronto !== undefined) return pronto;
  const partes = ehInstancia(item)
    ? [
        item.nome,
        item.premio,
        item.acesso,
        item.consumivel,
        item.episodio && `ep ${item.episodio}`,
        item.modo,
        ...ligaDaInstancia(item.id).map(({ nome }) => nome),
      ]
    : [
        item.nome,
        item.detalhe,
        item.local,
        item.npc,
        item.posicao,
        item.acesso,
        ...(item.objetivos ?? []),
        ...(item.recompensas ?? []),
        ...(item.recompensasPremium ?? []),
      ];
  const texto = normalizar(
    partes.flatMap((parte) => (parte ? [nomeEmTodosOsIdiomas(parte)] : [])).join(' '),
  );
  textosDeBusca.set(item.id, texto);
  return texto;
}

const idsPorPlaca = new Map<string, Set<string>>();
for (const { placa, instancias } of LIGA) {
  idsPorPlaca.set(placa, new Set([...(idsPorPlaca.get(placa) ?? []), ...instancias]));
}

function classificarRetorno({ retorno }: Instancia): FiltroDeRetorno {
  if (retorno.tipo === 'diario' || retorno.tipo === 'horas') return retorno.tipo;
  return retorno.tipo === 'dias' && retorno.quantidade < 7 ? 'dias' : 'semanal';
}

function missaoPassa(missao: Missao, filtros: Filtros, estado: Estado): boolean {
  return (
    (!filtros.faixa || missao.faixa === filtros.faixa) &&
    (!filtros.local || missao.local === filtros.local) &&
    !(filtros.soPendentes && estado.marcacoes[missao.id])
  );
}

function instanciaPassa(
  instancia: Instancia,
  filtros: Filtros,
  estado: Estado,
  agora: number,
): boolean {
  if (filtros.retorno && classificarRetorno(instancia) !== filtros.retorno) return false;
  if (filtros.soDisponiveis && !estaDisponivel(instancia, estado, agora)) return false;
  if (filtros.liga === 'pendente') return cacadasPendentes(instancia.id, estado, agora).length > 0;
  return !filtros.liga || !!idsPorPlaca.get(filtros.liga)?.has(instancia.id);
}

export function retornoDaInstancia(instancia: Instancia, estado: Estado, agora: number): number {
  return calcularRetorno(
    instancia,
    estado.registros[instancia.id]?.historico.at(-1)?.horario,
    agora,
  );
}

export function estaDisponivel(instancia: Instancia, estado: Estado, agora: number): boolean {
  return (
    nivelPermite(instancia, estado.personagem.nivel) &&
    !retornoDaInstancia(instancia, estado, agora)
  );
}

const porTexto = (ler: (missao: Missao) => string | undefined) => (a: Missao, b: Missao) =>
  traduzirNome(ler(a) ?? '').localeCompare(traduzirNome(ler(b) ?? ''), idiomaAtual());

function ordenar(itens: Grupo['itens'], ordem: Ordem): Grupo['itens'] {
  if (ordem === 'padrao') return itens;
  const comparar = {
    exp: (a: Missao, b: Missao) => b.expBase - a.expBase,
    nome: porTexto(({ nome }) => nome),
    local: porTexto(({ local }) => local),
    npc: porTexto(({ npc }) => npc),
  }[ordem];
  return [...(itens as Missao[])].sort(comparar);
}

export interface Secao {
  grupo: Grupo;
  /** Tudo que passa pelos filtros, mesmo com o grupo recolhido. */
  itens: Grupo['itens'];
  /** O que aparece na tela; vazio com o grupo recolhido. */
  data: Grupo['itens'];
  aberta: boolean;
}

/** Grupos da aba aberta com os itens que passam pelos filtros. */
export function montarSecoes(estado: Estado, filtros: Filtros, agora: number): Secao[] {
  const busca = normalizar(filtros.busca);
  const foraDaLista = new Set(estado.foraDaLista);
  const secoes: Secao[] = [];
  for (const grupo of GRUPOS[estado.aba]) {
    const itens = grupo.itens.filter(
      (item) =>
        !foraDaLista.has(item.id) &&
        combinaComPersonagem(item, estado) &&
        (!busca || textoDeBusca(item).includes(busca)) &&
        (ehInstancia(item)
          ? instanciaPassa(item, filtros, estado, agora)
          : missaoPassa(item, filtros, estado)),
    );
    if (!itens.length) continue;
    const aberta = !!busca || !estado.gruposRecolhidos.includes(grupo.id);
    const ordenados = estado.aba === 'instancias' ? itens : ordenar(itens, filtros.ordem);
    secoes.push({ grupo, itens: ordenados, data: aberta ? ordenados : [], aberta });
  }
  return secoes;
}
