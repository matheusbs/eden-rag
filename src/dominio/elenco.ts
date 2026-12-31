import { criarEstadoInicial, lerEstadoSalvo } from './estado';
import { criarQuadro, reduzir, type Acao, type Quadro } from './redutor';
import type { Estado } from './tipos';
import { t, traduzirNome } from '../idioma/idioma';

export const LIMITE_DE_PERSONAGENS = 20;
export const TAMANHO_DO_NOME = 24;

export interface PersonagemDoElenco {
  id: string;
  /** Vazio enquanto a pessoa não escolhe um: aí aparece a classe. */
  nome: string;
  quadro: Quadro;
}

/** Todos os personagens, cada um com o próprio quadro. Nunca fica vazio. */
export interface Elenco {
  ativo: string;
  personagens: PersonagemDoElenco[];
}

export type AcaoDoElenco =
  | Acao
  | { tipo: 'criarPersonagem' }
  | { tipo: 'trocarPersonagem'; id: string }
  | { tipo: 'renomearPersonagem'; nome: string }
  | { tipo: 'excluirPersonagem' };

export interface ElencoSalvo {
  ativo: string;
  personagens: { id: string; nome: string; estado: Estado }[];
}

const PRIMEIRO_ID = 'p1';
const FORMATO_DO_ID = /^p\d{1,9}$/;

export function criarElenco(estado: Estado): Elenco {
  return {
    ativo: PRIMEIRO_ID,
    personagens: [{ id: PRIMEIRO_ID, nome: '', quadro: criarQuadro(estado) }],
  };
}

export function personagemAtivo({ ativo, personagens }: Elenco): PersonagemDoElenco {
  return personagens.find(({ id }) => id === ativo) ?? personagens[0];
}

export function nomeDeExibicao({ nome, quadro }: PersonagemDoElenco, posicao: number): string {
  return (
    nome.trim() || traduzirNome(quadro.estado.personagem.classe) || t('Personagem {0}', posicao + 1)
  );
}

export function nomeDoAtivo(elenco: Elenco): string {
  const ativo = personagemAtivo(elenco);
  return nomeDeExibicao(ativo, elenco.personagens.indexOf(ativo));
}

export function prepararParaSalvar({ ativo, personagens }: Elenco): ElencoSalvo {
  return {
    ativo,
    personagens: personagens.map(({ id, nome, quadro }) => ({ id, nome, estado: quadro.estado })),
  };
}

/** Aceita também o formato antigo, de um personagem só. Nada do que vem salvo é confiável. */
export function lerElencoSalvo(valor: unknown, agora: number): Elenco {
  const origem = (typeof valor === 'object' && valor !== null ? valor : {}) as Record<
    string,
    unknown
  >;
  if (!Array.isArray(origem.personagens)) return criarElenco(lerEstadoSalvo(valor, agora));

  const personagens = new Map<string, PersonagemDoElenco>();
  for (const item of origem.personagens.slice(0, LIMITE_DE_PERSONAGENS)) {
    const { id, nome, estado } = (item ?? {}) as Record<string, unknown>;
    if (typeof id !== 'string' || !FORMATO_DO_ID.test(id) || personagens.has(id)) continue;
    personagens.set(id, {
      id,
      nome: typeof nome === 'string' ? nome.slice(0, TAMANHO_DO_NOME) : '',
      quadro: criarQuadro(lerEstadoSalvo(estado, agora)),
    });
  }
  const [primeiro] = personagens.values();
  if (!primeiro) return criarElenco(criarEstadoInicial(agora));
  const ativo = personagens.get(String(origem.ativo)) ?? primeiro;
  return { ativo: ativo.id, personagens: [...personagens.values()] };
}

function mudarAtivo(elenco: Elenco, mudanca: Partial<PersonagemDoElenco>): Elenco {
  return {
    ...elenco,
    personagens: elenco.personagens.map((personagem) =>
      personagem.id === elenco.ativo ? { ...personagem, ...mudanca } : personagem,
    ),
  };
}

/** Abre outro personagem na mesma aba em que a pessoa está. */
function trocar(elenco: Elenco, id: string, agora: number): Elenco {
  const { aba } = personagemAtivo(elenco).quadro.estado;
  const trocado = { ...elenco, ativo: id };
  const { quadro } = personagemAtivo(trocado);
  return mudarAtivo(trocado, { quadro: reduzir(quadro, { tipo: 'mudarAba', aba, agora }) });
}

export function reduzirElenco(
  elenco: Elenco,
  { agora, ...acao }: AcaoDoElenco & { agora: number },
): Elenco {
  const { ativo, personagens } = elenco;
  switch (acao.tipo) {
    case 'criarPersonagem': {
      if (personagens.length >= LIMITE_DE_PERSONAGENS) return elenco;
      const id = `p${Math.max(...personagens.map((item) => Number(item.id.slice(1)))) + 1}`;
      const novo = { id, nome: '', quadro: criarQuadro(criarEstadoInicial(agora)) };
      return trocar({ ...elenco, personagens: [...personagens, novo] }, id, agora);
    }
    case 'trocarPersonagem':
      if (acao.id === ativo || !personagens.some(({ id }) => id === acao.id)) return elenco;
      return trocar(elenco, acao.id, agora);
    case 'renomearPersonagem':
      return mudarAtivo(elenco, { nome: acao.nome.slice(0, TAMANHO_DO_NOME) });
    case 'excluirPersonagem': {
      if (personagens.length === 1) return elenco;
      const posicao = personagens.findIndex(({ id }) => id === ativo);
      const vizinho = personagens[posicao + 1] ?? personagens[posicao - 1];
      const trocado = trocar(elenco, vizinho.id, agora);
      return { ...trocado, personagens: trocado.personagens.filter(({ id }) => id !== ativo) };
    }
    default: {
      const { quadro } = personagemAtivo(elenco);
      const novo = reduzir(quadro, { ...(acao as Acao), agora });
      // Sem mudança, devolve o mesmo elenco para não redesenhar nem salvar à toa.
      return novo === quadro ? elenco : mudarAtivo(elenco, { quadro: novo });
    }
  }
}
