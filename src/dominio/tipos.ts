export type AbaDeMissao = 'eden' | 'limite' | 'ilusao' | 'evento';
export type Aba = AbaDeMissao | 'instancias';

export interface Missao {
  id: string;
  aba: AbaDeMissao;
  grupo: string;
  nomeDoGrupo: string;
  faixa?: string;
  nivel: number;
  nome: string;
  objetivos?: string[];
  detalhe?: string;
  local?: string;
  npc?: string;
  posicao?: string;
  /** Missão que precisa estar feita para entrar no local. */
  acesso?: string;
  expBase: number;
  expClasse: number;
  /** Volta depois de 7 dias, e não às 4h. */
  semanal?: boolean;
  /** Moedas do Éden, Pedras Ilusionais ou Certificados de Missão, conforme a aba. */
  moedas: number;
  temModoHistoria: boolean;
  recompensas?: string[];
  recompensasPremium?: string[];
}

export type Retorno =
  | { tipo: 'diario' }
  | { tipo: 'dias'; quantidade: number }
  | { tipo: 'horas'; quantidade: number }
  /** Volta no próximo desses dias (0 = domingo). */
  | { tipo: 'diaDaSemana'; dias: number[] }
  /** Só pode ser feita nesses dias. */
  | { tipo: 'fimDeSemana'; dias: number[] };

export interface Instancia {
  id: string;
  grupo: string;
  nomeDoGrupo: string;
  nivel: number;
  nivelMaximo?: number;
  nome: string;
  episodio?: string;
  modo?: string;
  retorno: Retorno;
  acesso?: string;
  consumivel?: string;
  premio: string;
  premioContavel: boolean;
}

export type Placa = 'A' | 'B' | 'C' | 'facil' | 'dificil' | 'troca';

export interface ItemDaLiga {
  id: string;
  placa: Placa;
  instancias: string[];
  nome: string;
  moedas: number;
  exp: number;
  nivelMinimo: number;
  observacao?: string;
}

/** 1 = cumprida; 2 = cumprida com a EXP em dobro do Modo História. */
export type Marcacao = 1 | 2;

export interface Bonus {
  manualBase: number;
  manualClasse: number;
  servidor: number;
  biscoiteira: boolean;
}

export type FiltroDePersonagem = 'tudo' | 'nivel' | 'nivelComAcesso';

export interface Personagem {
  /** 0 = não informado. */
  nivel: number;
  /** Porcentagem de EXP já juntada no nível atual, de 0 a 99. */
  progresso: number;
  classe: string;
  acessos: string[];
  filtro: FiltroDePersonagem;
}

export interface RegistroDeInstancia {
  vezes: number;
  totalGanho: number;
  ultimoGanho: number;
  /** Os registros mais recentes, do mais antigo para o mais novo. */
  historico: { horario: number; ganho: number }[];
}

export interface RegistroDaLiga {
  vezes: number;
  horarios: number[];
}

export interface Estado {
  aba: Aba;
  marcacoes: Record<string, Marcacao>;
  /** Vale para todas as listas, como no jogo. */
  bonus: Bonus;
  sinoPremium: boolean;
  personagem: Personagem;
  foraDaLista: string[];
  gruposRecolhidos: string[];
  gruposCompletos: string[];
  registros: Record<string, RegistroDeInstancia>;
  liga: Record<string, RegistroDaLiga>;
  somarLigaAoRegistrar: boolean;
  /** Dia do jogo a que as marcações diárias pertencem. */
  diaAtual: number;
  /** Dia do jogo em que cada missão semanal foi marcada. */
  diasDasSemanais: Record<string, number>;
  /** Marcadas em dias anteriores: a EXP delas já está no nível informado. */
  jaContadas: string[];
}
