import type { Elenco } from '../dominio/elenco';
import type { Filtros } from '../dominio/listagem';
import type { Aba, Estado } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';

/** O que controla a lista, no painel do computador e no topo do celular. */
export interface PropsDoTopo {
  elenco: Elenco;
  estado: Estado;
  agora: number;
  abas: { id: Aba; nome: string; nomeCurto: string; liberados?: number }[];
  naLista: number;
  filtros: Filtros;
  mudarFiltros: (mudanca: Partial<Filtros>) => void;
  mensagem: string;
  falhaAoSalvar: boolean;
  aoResetar: () => void;
  executar: Executar;
}
