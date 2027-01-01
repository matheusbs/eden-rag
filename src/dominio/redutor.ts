import {
  GRUPOS,
  IDS_DAS_SEMANAIS,
  INSTANCIAS,
  itensDaAba,
  LIGA,
  MISSOES,
  MISSOES_QUE_VOLTAM,
  TODAS_AS_MISSOES,
} from '../dados/catalogo';
import { t, traduzirNome } from '../idioma/idioma';
import {
  criarEstadoInicial,
  GANHO_MAXIMO,
  lerBonus,
  lerInteiro,
  lerPersonagem,
  LIMITE_DO_HISTORICO,
} from './estado';
import { SEM_BONUS } from './experiencia';
import { cacadasPendentes, feitaHoje } from './liga';
import { combinaComPersonagem } from './requisitos';
import { calcularRetorno, diaDoJogo } from './tempo';
import { contar } from './texto';
import type { Aba, Bonus, Estado, Personagem } from './tipos';

export type Acao =
  | { tipo: 'tique' }
  | { tipo: 'limparMensagem' }
  | { tipo: 'mudarAba'; aba: Aba }
  | { tipo: 'marcar'; ids: string[]; cumprida: boolean }
  | { tipo: 'alternarDobro'; id: string }
  | { tipo: 'mudarBonus'; mudanca: Partial<Bonus> }
  | { tipo: 'alternarSinoPremium' }
  | { tipo: 'mudarPersonagem'; mudanca: Partial<Personagem> }
  | { tipo: 'alternarAcesso'; acesso: string }
  | { tipo: 'tirarDaLista'; ids: string[] }
  | { tipo: 'devolverParaLista'; ids: string[] }
  | { tipo: 'alternarGrupo'; id: string }
  | { tipo: 'recolherTudo'; recolher: boolean }
  | { tipo: 'registrar'; id: string; ganho: number }
  | { tipo: 'apagarRegistro'; id: string; horario: number }
  | { tipo: 'alternarCacada'; id: string }
  | { tipo: 'trocarItem'; id: string }
  | { tipo: 'apagarRegistroDaLiga'; id: string; horario: number }
  | { tipo: 'alternarSomaDaLiga' }
  | { tipo: 'limparAba' }
  | { tipo: 'resetarTudo' }
  | { tipo: 'desfazer' };

type ParteReversivel = Pick<
  Estado,
  'marcacoes' | 'foraDaLista' | 'registros' | 'liga' | 'diasDasSemanais'
>;

export interface Quadro {
  estado: Estado;
  /** O que cada aba pode desfazer, do mais antigo para o mais novo. */
  desfazer: Record<Aba, ParteReversivel[]>;
  mensagem: string;
}

const LIMITE_DE_DESFAZER = 50;
const DIAS_DA_SEMANAL = 7;

export function criarQuadro(estado: Estado): Quadro {
  return {
    estado,
    desfazer: { eden: [], limite: [], ilusao: [], evento: [], instancias: [] },
    mensagem: '',
  };
}

/** Às 4h zera as diárias, o manual e a biscoiteira. O bônus do servidor, o evento e o resto ficam. */
function virarDia(quadro: Quadro, agora: number): Quadro {
  const { estado } = quadro;
  const hoje = diaDoJogo(agora);
  if (estado.diaAtual === hoje) return quadro;
  // O relógio do aparelho estava adiantado: acerta o dia sem apagar nada.
  if (estado.diaAtual > hoje) return { ...quadro, estado: { ...estado, diaAtual: hoje } };

  const diasDasSemanais = Object.fromEntries(
    Object.entries(estado.diasDasSemanais).filter(([, dia]) => hoje < dia + DIAS_DA_SEMANAL),
  );
  const marcacoes = { ...estado.marcacoes };
  let zerouAlguma = false;
  for (const { id } of MISSOES_QUE_VOLTAM) {
    if (!marcacoes[id] || diasDasSemanais[id]) continue;
    delete marcacoes[id];
    zerouAlguma = true;
  }
  return {
    estado: {
      ...estado,
      marcacoes,
      bonus: { ...SEM_BONUS, servidor: estado.bonus.servidor },
      jaContadas: Object.keys(marcacoes),
      diaAtual: hoje,
      diasDasSemanais,
    },
    desfazer: { ...quadro.desfazer, eden: [], limite: [], ilusao: [] },
    mensagem: zerouAlguma ? t('Novo dia: diárias zeradas às 4h.') : quadro.mensagem,
  };
}

/** Recolhe o grupo que acabou de ficar completo e reabre o que deixou de estar. */
function ajustarGrupos(quadro: Quadro, agora: number): Quadro {
  const { estado } = quadro;
  const recolhidos = new Set(estado.gruposRecolhidos);
  const completos = new Set(estado.gruposCompletos);
  const foraDaLista = new Set(estado.foraDaLista);
  let { mensagem } = quadro;
  let mudou = false;

  const feito = (item: (typeof INSTANCIAS)[number] | (typeof TODAS_AS_MISSOES)[number]) =>
    'retorno' in item
      ? calcularRetorno(item, estado.registros[item.id]?.historico.at(-1)?.horario, agora) > 0
      : !!estado.marcacoes[item.id];

  for (const grupo of Object.values(GRUPOS).flat()) {
    const itens = grupo.itens.filter(
      (item) => !foraDaLista.has(item.id) && combinaComPersonagem(item, estado),
    );
    const completo = itens.length > 0 && itens.every(feito);
    if (completo === completos.has(grupo.id)) continue;
    mudou = true;
    if (completo) {
      completos.add(grupo.id);
      recolhidos.add(grupo.id);
      if (grupo.aba === estado.aba)
        mensagem = t('{0}: tudo feito, grupo recolhido.', traduzirNome(grupo.nome));
    } else {
      completos.delete(grupo.id);
      recolhidos.delete(grupo.id);
    }
  }
  if (!mudou) return quadro;
  return {
    ...quadro,
    estado: { ...estado, gruposRecolhidos: [...recolhidos], gruposCompletos: [...completos] },
    mensagem,
  };
}

function mudar(quadro: Quadro, mudanca: Partial<Estado>, mensagem = quadro.mensagem): Quadro {
  return { ...quadro, estado: { ...quadro.estado, ...mudanca }, mensagem };
}

/** Igual a `mudar`, mas guarda como estava para o Desfazer da aba aberta. */
function mudarComVolta(quadro: Quadro, mudanca: Partial<Estado>, mensagem = ''): Quadro {
  const { aba, marcacoes, foraDaLista, registros, liga, diasDasSemanais } = quadro.estado;
  const anteriores = [
    ...quadro.desfazer[aba],
    { marcacoes, foraDaLista, registros, liga, diasDasSemanais },
  ].slice(-LIMITE_DE_DESFAZER);
  return {
    ...mudar(quadro, mudanca, mensagem),
    desfazer: { ...quadro.desfazer, [aba]: anteriores },
  };
}

/** Troca só o que pertence à aba, para não reverter mudanças feitas nas outras. */
function desfazer(quadro: Quadro): Quadro {
  const { estado } = quadro;
  const anterior = quadro.desfazer[estado.aba].at(-1);
  if (!anterior) return quadro;
  const idsDaAba = new Set(itensDaAba(estado.aba).map(({ id }) => id));

  const trocarOsDaAba = <T>(atual: Record<string, T>, antigo: Record<string, T>) =>
    Object.fromEntries([
      ...Object.entries(atual).filter(([id]) => !idsDaAba.has(id)),
      ...Object.entries(antigo).filter(([id]) => idsDaAba.has(id)),
    ]);
  const foraDaLista = [
    ...estado.foraDaLista.filter((id) => !idsDaAba.has(id)),
    ...anterior.foraDaLista.filter((id) => idsDaAba.has(id)),
  ];
  const mudanca: Partial<Estado> = {
    marcacoes: trocarOsDaAba(estado.marcacoes, anterior.marcacoes),
    diasDasSemanais: trocarOsDaAba(estado.diasDasSemanais, anterior.diasDasSemanais),
    foraDaLista,
  };
  if (estado.aba === 'instancias') {
    mudanca.registros = anterior.registros;
    mudanca.liga = anterior.liga;
  }
  return {
    ...mudar(quadro, mudanca, t('Alteração desfeita.')),
    desfazer: { ...quadro.desfazer, [estado.aba]: quadro.desfazer[estado.aba].slice(0, -1) },
  };
}

function marcar(quadro: Quadro, ids: string[], cumprida: boolean): Quadro {
  const { estado } = quadro;
  const idsQueMudam = ids.filter((id) => !!estado.marcacoes[id] !== cumprida);
  if (!idsQueMudam.length) return quadro;
  const marcacoes = { ...estado.marcacoes };
  for (const id of idsQueMudam) {
    if (cumprida) marcacoes[id] = 1;
    else delete marcacoes[id];
  }
  const diasDasSemanais = Object.fromEntries(
    IDS_DAS_SEMANAIS.filter((id) => marcacoes[id]).map((id) => [
      id,
      estado.diasDasSemanais[id] ?? estado.diaAtual,
    ]),
  );
  const jaContadas = cumprida
    ? estado.jaContadas.filter((id) => !idsQueMudam.includes(id))
    : estado.jaContadas;
  return mudarComVolta(quadro, { marcacoes, diasDasSemanais, jaContadas });
}

function semPosicao<T>(lista: T[], posicao: number): T[] {
  return lista.filter((_, indice) => indice !== posicao);
}

function incluirNaLiga(liga: Estado['liga'], id: string, agora: number): Estado['liga'] {
  const { vezes = 0, horarios = [] } = liga[id] ?? {};
  return {
    ...liga,
    [id]: { vezes: vezes + 1, horarios: [...horarios, agora].slice(-LIMITE_DO_HISTORICO) },
  };
}

function retirarDaLiga(liga: Estado['liga'], id: string, horario: number): Estado['liga'] {
  const registro = liga[id];
  const posicao = registro?.horarios.lastIndexOf(horario) ?? -1;
  if (!registro || posicao < 0) return liga;
  const { [id]: _, ...outros } = liga;
  if (registro.vezes <= 1) return outros;
  return {
    ...outros,
    [id]: { vezes: registro.vezes - 1, horarios: semPosicao(registro.horarios, posicao) },
  };
}

function registrar(quadro: Quadro, id: string, ganhoInformado: number, agora: number): Quadro {
  const { estado } = quadro;
  const instancia = INSTANCIAS.find((item) => item.id === id);
  if (!instancia) return quadro;
  const ganho = instancia.premioContavel ? lerInteiro(ganhoInformado, GANHO_MAXIMO) : 0;
  const registro = estado.registros[id];
  const registros = {
    ...estado.registros,
    [id]: {
      vezes: (registro?.vezes ?? 0) + 1,
      totalGanho: (registro?.totalGanho ?? 0) + ganho,
      ultimoGanho: ganho,
      historico: [...(registro?.historico ?? []), { horario: agora, ganho }].slice(
        -LIMITE_DO_HISTORICO,
      ),
    },
  };

  let { liga } = estado;
  let complemento = '.';
  if (estado.somarLigaAoRegistrar) {
    const pendentes = cacadasPendentes(id, estado, agora);
    const possiveis = cacadasPendentes(id, { ...estado, liga: {} }, agora);
    const [unica] = pendentes;
    if (unica && possiveis.length === 1) {
      liga = incluirNaLiga(liga, unica.id, agora);
      complemento = t(', +{0} da Liga.', contar(unica.moedas, 'moeda', 'moedas'));
    } else if (pendentes.length) {
      complemento = t('. Marque a missão da Liga que você fez.');
    }
  }
  return mudarComVolta(
    quadro,
    { registros, liga },
    t('{0} registrada{1}', traduzirNome(instancia.nome), complemento),
  );
}

function apagarRegistro(quadro: Quadro, id: string, horario: number): Quadro {
  const registro = quadro.estado.registros[id];
  const posicao = registro?.historico.findIndex((item) => item.horario === horario) ?? -1;
  if (!registro || posicao < 0) return quadro;
  const { ganho } = registro.historico[posicao];
  return mudarComVolta(quadro, {
    registros: {
      ...quadro.estado.registros,
      [id]: {
        ...registro,
        vezes: Math.max(0, registro.vezes - 1),
        totalGanho: Math.max(0, registro.totalGanho - ganho),
        historico: semPosicao(registro.historico, posicao),
      },
    },
  });
}

function mudarPersonagem(quadro: Quadro, mudanca: Partial<Personagem>): Quadro {
  const { personagem } = quadro.estado;
  const novo = lerPersonagem({ ...personagem, ...mudanca });
  // A porcentagem era do nível anterior.
  if (novo.nivel !== personagem.nivel && mudanca.progresso === undefined) novo.progresso = 0;
  // Na primeira vez que a pessoa informa o nível, a lista já passa a segui-lo.
  if (!personagem.nivel && novo.nivel && novo.filtro === 'tudo') novo.filtro = 'nivel';
  return mudar(quadro, { personagem: novo });
}

function limparAba(quadro: Quadro): Quadro {
  const { estado } = quadro;
  if (estado.aba === 'instancias') {
    return mudarComVolta(
      quadro,
      { registros: {}, liga: {} },
      t('Registros apagados. Use Desfazer para voltar.'),
    );
  }
  const limpo = marcar(
    quadro,
    MISSOES[estado.aba].map(({ id }) => id),
    false,
  );
  return { ...limpo, mensagem: t('Marcações limpas. Use Desfazer para voltar.') };
}

function aplicar(quadro: Quadro, acao: Acao, agora: number): Quadro {
  const { estado } = quadro;
  switch (acao.tipo) {
    case 'tique':
      return quadro;
    case 'limparMensagem':
      return quadro.mensagem ? { ...quadro, mensagem: '' } : quadro;
    case 'mudarAba':
      return mudar(quadro, { aba: acao.aba }, '');
    case 'marcar':
      return marcar(quadro, acao.ids, acao.cumprida);
    case 'alternarDobro': {
      const missao = TODAS_AS_MISSOES.find(({ id }) => id === acao.id);
      if (!missao?.temModoHistoria) return quadro;
      const marcacao = estado.marcacoes[acao.id] === 2 ? 1 : 2;
      return mudarComVolta(quadro, { marcacoes: { ...estado.marcacoes, [acao.id]: marcacao } });
    }
    case 'mudarBonus':
      return mudar(quadro, { bonus: lerBonus({ ...estado.bonus, ...acao.mudanca }) });
    case 'alternarSinoPremium':
      return mudar(quadro, { sinoPremium: !estado.sinoPremium });
    case 'mudarPersonagem':
      return mudarPersonagem(quadro, acao.mudanca);
    case 'alternarAcesso': {
      const { acessos } = estado.personagem;
      const tinha = acessos.includes(acao.acesso);
      return {
        ...mudarPersonagem(quadro, {
          acessos: tinha ? acessos.filter((a) => a !== acao.acesso) : [...acessos, acao.acesso],
        }),
        mensagem: t(
          tinha ? 'Acesso desmarcado: {0}.' : 'Acesso marcado: {0}.',
          traduzirNome(acao.acesso),
        ),
      };
    }
    case 'tirarDaLista': {
      const novos = acao.ids.filter((id) => !estado.foraDaLista.includes(id));
      if (!novos.length) return quadro;
      return mudarComVolta(
        quadro,
        { foraDaLista: [...estado.foraDaLista, ...novos] },
        novos.length > 1
          ? t('{0} foram para “Não quero fazer”, no fim da lista.', novos.length)
          : t('Foi para “Não quero fazer”, no fim da lista.'),
      );
    }
    case 'devolverParaLista':
      return mudarComVolta(
        quadro,
        { foraDaLista: estado.foraDaLista.filter((id) => !acao.ids.includes(id)) },
        acao.ids.length > 1
          ? t('{0} voltaram para a lista.', acao.ids.length)
          : t('Voltou para a lista.'),
      );
    case 'alternarGrupo':
      return mudar(quadro, {
        gruposRecolhidos: estado.gruposRecolhidos.includes(acao.id)
          ? estado.gruposRecolhidos.filter((id) => id !== acao.id)
          : [...estado.gruposRecolhidos, acao.id],
      });
    case 'recolherTudo': {
      const idsDaAba = GRUPOS[estado.aba].map(({ id }) => id);
      const outros = estado.gruposRecolhidos.filter((id) => !idsDaAba.includes(id));
      return mudar(quadro, { gruposRecolhidos: acao.recolher ? [...outros, ...idsDaAba] : outros });
    }
    case 'registrar':
      return registrar(quadro, acao.id, acao.ganho, agora);
    case 'apagarRegistro':
      return apagarRegistro(quadro, acao.id, acao.horario);
    case 'alternarCacada': {
      const cacada = LIGA.find(({ id }) => id === acao.id);
      if (!cacada) return quadro;
      const ultimo = estado.liga[acao.id]?.horarios.at(-1);
      return ultimo !== undefined && feitaHoje(cacada, estado.liga, agora)
        ? mudarComVolta(
            quadro,
            { liga: retirarDaLiga(estado.liga, acao.id, ultimo) },
            t('Missão da Liga desmarcada.'),
          )
        : mudarComVolta(
            quadro,
            { liga: incluirNaLiga(estado.liga, acao.id, agora) },
            t('+{0} da Liga.', contar(cacada.moedas, 'moeda', 'moedas')),
          );
    }
    case 'trocarItem': {
      const troca = LIGA.find(({ id }) => id === acao.id);
      if (!troca) return quadro;
      return mudarComVolta(
        quadro,
        { liga: incluirNaLiga(estado.liga, acao.id, agora) },
        `${traduzirNome(troca.nome)}: +${contar(troca.moedas, 'moeda', 'moedas')}.`,
      );
    }
    case 'apagarRegistroDaLiga':
      return mudarComVolta(quadro, {
        liga: retirarDaLiga(estado.liga, acao.id, acao.horario),
      });
    case 'alternarSomaDaLiga':
      return mudar(quadro, { somarLigaAoRegistrar: !estado.somarLigaAoRegistrar });
    case 'limparAba':
      return limparAba(quadro);
    case 'resetarTudo':
      return {
        ...criarQuadro({ ...criarEstadoInicial(agora), aba: estado.aba }),
        mensagem: t('Tudo apagado. O quadro voltou ao início.'),
      };
    case 'desfazer':
      return desfazer(quadro);
  }
}

/** O horário vem de fora: o mesmo quadro e a mesma ação dão sempre o mesmo resultado, e só o idioma das mensagens varia. */
export function reduzir(quadro: Quadro, { agora, ...acao }: Acao & { agora: number }): Quadro {
  return ajustarGrupos(aplicar(virarDia(quadro, agora), acao as Acao, agora), agora);
}
