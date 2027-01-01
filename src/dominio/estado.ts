import {
  ABAS,
  GRUPOS,
  IDS_DAS_SEMANAIS,
  INSTANCIAS,
  LIGA,
  MISSOES,
  MISSOES_DE_ACESSO,
  TODAS_AS_MISSOES,
} from '../dados/catalogo';
import { CLASSES } from '../dados/classes';
import { SEM_BONUS } from './experiencia';
import { diaDoJogo } from './tempo';
import type {
  Bonus,
  Estado,
  FiltroDePersonagem,
  Marcacao,
  Personagem,
  RegistroDaLiga,
  RegistroDeInstancia,
} from './tipos';

export const NIVEL_MAXIMO = 275;
export const BONUS_MAXIMO_DO_SERVIDOR = 1000;
export const LIMITE_DO_HISTORICO = 50;
export const GANHO_MAXIMO = 1e13;

const IDS_DE_MISSOES = TODAS_AS_MISSOES.map(({ id }) => id);
const IDS_DO_EVENTO = new Set(MISSOES.evento.map(({ id }) => id));
const IDS_DE_INSTANCIAS = INSTANCIAS.map(({ id }) => id);
const IDS_DE_GRUPOS = Object.values(GRUPOS).flatMap((grupos) => grupos.map(({ id }) => id));
const FILTROS: FiltroDePersonagem[] = ['tudo', 'nivel', 'nivelComAcesso'];

export function criarEstadoInicial(agora: number): Estado {
  return {
    aba: 'eden',
    marcacoes: {},
    bonus: SEM_BONUS,
    sinoPremium: false,
    personagem: { nivel: 0, progresso: 0, classe: '', acessos: [], filtro: 'tudo' },
    foraDaLista: [],
    gruposRecolhidos: [],
    gruposCompletos: [],
    registros: {},
    liga: {},
    somarLigaAoRegistrar: true,
    diaAtual: diaDoJogo(agora),
    diasDasSemanais: {},
    jaContadas: [],
  };
}

type Desconhecido = Record<string, unknown>;

function comoObjeto(valor: unknown): Desconhecido {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
    ? (valor as Desconhecido)
    : {};
}

const comoLista = (valor: unknown): unknown[] => (Array.isArray(valor) ? valor : []);

/** Inteiro entre 0 e o máximo; qualquer outra coisa vira 0. */
export function lerInteiro(valor: unknown, maximo: number): number {
  const numero = typeof valor === 'string' || typeof valor === 'number' ? Number(valor) : NaN;
  return Number.isFinite(numero) ? Math.min(maximo, Math.max(0, Math.floor(numero))) : 0;
}

function filtrarConhecidos(valor: unknown, conhecidos: string[]): string[] {
  const lista = new Set(comoLista(valor));
  return conhecidos.filter((item) => lista.has(item));
}

/** Lê só as chaves conhecidas, então dados salvos nunca criam chaves novas no estado. */
function lerMapa<T>(
  valor: unknown,
  chaves: string[],
  ler: (item: unknown) => T | undefined,
): Record<string, T> {
  const origem = comoObjeto(valor);
  const resultado: Record<string, T> = {};
  for (const chave of chaves) {
    if (!Object.hasOwn(origem, chave)) continue;
    const item = ler(origem[chave]);
    if (item !== undefined) resultado[chave] = item;
  }
  return resultado;
}

export function lerBonus(valor: unknown): Bonus {
  const origem = comoObjeto(valor);
  return {
    manualBase: lerInteiro(origem.manualBase, 200),
    manualClasse: lerInteiro(origem.manualClasse, 200),
    servidor: lerInteiro(origem.servidor, BONUS_MAXIMO_DO_SERVIDOR),
    biscoiteira: origem.biscoiteira === true,
  };
}

/** Antes cada lista tinha o próprio bônus: desse formato, fica o maior. */
function lerBonusSalvo(valor: unknown): Bonus {
  const origem = comoObjeto(valor);
  const antigos = ['eden', 'limite', 'ilusao', 'evento'].filter((aba) => aba in origem);
  if (!antigos.length) return lerBonus(origem);
  const somar = (bonus: Bonus) => bonus.servidor + bonus.manualBase;
  return antigos
    .map((aba) => lerBonus(origem[aba]))
    .reduce((maior, bonus) => (somar(bonus) > somar(maior) ? bonus : maior));
}

export function lerPersonagem(valor: unknown): Personagem {
  const origem = comoObjeto(valor);
  const classe = origem.classe;
  return {
    nivel: lerInteiro(origem.nivel, NIVEL_MAXIMO),
    progresso: lerInteiro(origem.progresso, 99),
    classe: typeof classe === 'string' && CLASSES.has(classe) ? classe : '',
    acessos: filtrarConhecidos(origem.acessos, MISSOES_DE_ACESSO),
    filtro: FILTROS.find((filtro) => filtro === origem.filtro) ?? 'tudo',
  };
}

function lerRegistro(valor: unknown): RegistroDeInstancia | undefined {
  const origem = comoObjeto(valor);
  const vezes = lerInteiro(origem.vezes, GANHO_MAXIMO);
  const ultimoGanho = lerInteiro(origem.ultimoGanho, GANHO_MAXIMO);
  if (!vezes && !ultimoGanho) return undefined;
  return {
    vezes,
    ultimoGanho,
    totalGanho: lerInteiro(origem.totalGanho, GANHO_MAXIMO),
    historico: comoLista(origem.historico)
      .map(comoObjeto)
      .map(({ horario, ganho }) => ({
        horario: lerInteiro(horario, Number.MAX_SAFE_INTEGER),
        ganho: lerInteiro(ganho, GANHO_MAXIMO),
      }))
      .filter(({ horario }) => horario > 0)
      .slice(-LIMITE_DO_HISTORICO),
  };
}

function lerRegistroDaLiga(valor: unknown): RegistroDaLiga | undefined {
  const origem = comoObjeto(valor);
  const vezes = lerInteiro(origem.vezes, GANHO_MAXIMO);
  if (!vezes) return undefined;
  return {
    vezes,
    horarios: comoLista(origem.horarios)
      .map((horario) => lerInteiro(horario, Number.MAX_SAFE_INTEGER))
      .filter((horario) => horario > 0)
      .slice(-LIMITE_DO_HISTORICO),
  };
}

/** Toda semanal marcada precisa de um dia; sem ele, conta a partir de `diaAtual`. */
function lerDiasDasSemanais(
  origem: Desconhecido,
  marcacoes: Estado['marcacoes'],
  diaAtual: number,
): Record<string, number> {
  const dias = comoObjeto(origem.diasDasSemanais);
  return Object.fromEntries(
    IDS_DAS_SEMANAIS.filter((id) => marcacoes[id]).map((id) => [
      id,
      // `diaDaSemanal` é de quando só existia a semanal do Além do Limite.
      lerInteiro(dias[id] ?? origem.diaDaSemanal, Number.MAX_SAFE_INTEGER) || diaAtual,
    ]),
  );
}

/**
 * Monta um estado válido a partir do que estava salvo.
 * O armazenamento do aparelho pode ter sido editado ou vir de outra versão: nada dele é confiável.
 */
export function lerEstadoSalvo(valor: unknown, agora: number): Estado {
  const inicial = criarEstadoInicial(agora);
  const origem = comoObjeto(valor);
  const marcacoes = lerMapa(origem.marcacoes, IDS_DE_MISSOES, (item) =>
    item === 1 || item === 2 ? (item as Marcacao) : undefined,
  );
  const diaAtual = lerInteiro(origem.diaAtual, Number.MAX_SAFE_INTEGER) || inicial.diaAtual;
  const diasDasSemanais = lerDiasDasSemanais(origem, marcacoes, diaAtual);
  return {
    aba: ABAS.find(({ id }) => id === origem.aba)?.id ?? inicial.aba,
    marcacoes,
    bonus: lerBonusSalvo(origem.bonus),
    sinoPremium: origem.sinoPremium === true,
    personagem: lerPersonagem(origem.personagem),
    foraDaLista: filtrarConhecidos(origem.foraDaLista, [...IDS_DE_MISSOES, ...IDS_DE_INSTANCIAS]),
    gruposRecolhidos: filtrarConhecidos(origem.gruposRecolhidos, IDS_DE_GRUPOS),
    gruposCompletos: filtrarConhecidos(origem.gruposCompletos, IDS_DE_GRUPOS),
    registros: lerMapa(origem.registros, IDS_DE_INSTANCIAS, lerRegistro),
    liga: lerMapa(
      origem.liga,
      LIGA.map(({ id }) => id),
      lerRegistroDaLiga,
    ),
    somarLigaAoRegistrar: origem.somarLigaAoRegistrar !== false,
    diaAtual,
    diasDasSemanais,
    jaContadas: Array.isArray(origem.jaContadas)
      ? filtrarConhecidos(origem.jaContadas, IDS_DE_MISSOES)
      : IDS_DE_MISSOES.filter(
          (id) => marcacoes[id] && (IDS_DO_EVENTO.has(id) || diasDasSemanais[id] < diaAtual),
        ),
  };
}
