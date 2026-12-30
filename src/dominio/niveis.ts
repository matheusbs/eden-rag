import experiencia from '../dados/experiencia.json';

/** Último nível da tabela oficial (ro.gnjoyamericas.com, "EXP por Level"). */
export const ULTIMO_NIVEL_DA_TABELA = 200;

/** Não renascem, então até o 99 seguem a tabela mais leve. */
const CLASSES_EXPANDIDAS = new Set([
  'Ceifador de Almas',
  'Insurgente',
  'Invocador (Doram)',
  'Kagerou',
  'Mestre Estelar',
  'Oboro',
  'Superaprendiz',
]);

export interface PosicaoNoNivel {
  nivel: number;
  /** EXP já juntada dentro do nível atual. */
  exp: number;
}

/** EXP para sair de `nivel` e chegar ao seguinte; indefinida no fim da tabela. */
export function expParaSubir(nivel: number, classe: string): number | undefined {
  const seguinte = nivel + 1;
  if (seguinte >= 100) return experiencia.nivel100OuMais[seguinte - 100];
  const tabela = CLASSES_EXPANDIDAS.has(classe)
    ? experiencia.naoTranscendental
    : experiencia.transcendental;
  return tabela[seguinte - 2];
}

/** Aplica uma entrega de EXP, subindo quantos níveis ela permitir até `maximoDeNiveis`. */
function receber(
  posicao: PosicaoNoNivel,
  ganho: number,
  classe: string,
  maximoDeNiveis: number,
): PosicaoNoNivel {
  let { nivel, exp } = posicao;
  exp += ganho;
  let subiu = 0;
  let necessaria = expParaSubir(nivel, classe);
  while (necessaria !== undefined && exp >= necessaria) {
    // O que passar do limite se perde: a barra para logo antes de completar.
    if (subiu === maximoDeNiveis) return { nivel, exp: necessaria - 1 };
    exp -= necessaria;
    nivel++;
    subiu++;
    necessaria = expParaSubir(nivel, classe);
  }
  return { nivel, exp: necessaria === undefined ? 0 : exp };
}

export interface Previsao {
  nivel: number;
  /** De 0 a 99. */
  porcentagem: number;
}

export interface PrevisaoDeNivel {
  /** Aproveitando toda a EXP. */
  somada: Previsao;
  /** Se o jogo só deixar subir um nível por missão entregue, na ordem da lista. */
  umNivelPorMissao: Previsao;
}

/** Nível em que o personagem fica depois de receber as EXPs; nulo fora da tabela. */
export function preverNivel(
  personagem: { nivel: number; progresso: number; classe: string },
  ganhos: number[],
): PrevisaoDeNivel | null {
  const { nivel, progresso, classe } = personagem;
  const necessaria = nivel > 0 ? expParaSubir(nivel, classe) : undefined;
  if (necessaria === undefined) return null;
  const inicio = { nivel, exp: Math.floor((necessaria * progresso) / 100) };

  const resumir = (posicao: PosicaoNoNivel): Previsao => {
    const seguinte = expParaSubir(posicao.nivel, classe);
    return {
      nivel: posicao.nivel,
      porcentagem: seguinte ? Math.floor((posicao.exp * 100) / seguinte) : 0,
    };
  };
  const total = ganhos.reduce((soma, ganho) => soma + ganho, 0);
  return {
    // Sem missão nenhuma, mostra o que a pessoa informou, sem perda por arredondamento.
    somada: total
      ? resumir(receber(inicio, total, classe, Infinity))
      : { nivel, porcentagem: progresso },
    umNivelPorMissao: total
      ? resumir(ganhos.reduce((posicao, ganho) => receber(posicao, ganho, classe, 1), inicio))
      : { nivel, porcentagem: progresso },
  };
}
