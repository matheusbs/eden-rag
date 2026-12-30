import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  SectionList,
  StyleSheet,
  View,
  type SectionListRenderItem,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ABAS, itensDaAba } from '../dados/catalogo';
import { AGENTE_JOEL, ENTRADAS } from '../dados/entradas';
import { nomeDoAtivo } from '../dominio/elenco';
import { calcularExp } from '../dominio/experiencia';
import { indicarConteudo } from '../dominio/indicacao';
import {
  ehInstancia,
  estaDisponivel,
  montarSecoes,
  retornoDaInstancia,
  SEM_FILTROS,
  type Filtros,
  type Secao,
} from '../dominio/listagem';
import { acessoLiberado, nivelPermite } from '../dominio/requisitos';
import { diaDoJogo, formatarRetorno, inicioDoDia } from '../dominio/tempo';
import { formatarNumero } from '../dominio/texto';
import type { Estado, Instancia, Missao } from '../dominio/tipos';
import { useQuadro } from '../estado/useQuadro';
import { BarraDeFiltros } from './BarraDeFiltros';
import { AcoesDaLista } from './AcoesDaLista';
import { Botao } from './Botao';
import { BotaoDeMapa } from './BotaoDeMapa';
import { Cabecalho } from './Cabecalho';
import { CabecalhoDeGrupo } from './CabecalhoDeGrupo';
import type { SituacaoDaCaixa } from './CaixaDeMarcar';
import { EntradaDaCaverna } from './EntradaDaCaverna';
import { LinhaDeInstancia } from './LinhaDeInstancia';
import { LinhaDeMissao } from './LinhaDeMissao';
import { Paisagem } from './Paisagem';
import { Resumo } from './Resumo';
import { RodapeDaLista } from './RodapeDaLista';
import {
  DentroDoPainel,
  LARGURA_DO_PAINEL,
  RAIO,
  useCores,
  useTelaLarga,
  useTemPainel,
} from './tema';
import { Texto } from './Texto';
import { Vidro } from './Vidro';

function descreverSituacao(instancia: Instancia, volta: number, nivel: number, agora: number) {
  if (volta) return `Volta ${formatarRetorno(volta, agora)}`;
  if (nivelPermite(instancia, nivel)) return 'Disponível';
  return nivel < instancia.nivel
    ? `A partir do nível ${instancia.nivel}`
    : `Só até o nível ${instancia.nivelMaximo}`;
}

function resumirGrupo({ grupo }: Secao, estado: Estado, agora: number): string {
  const considerados = grupo.itens.filter(
    ({ id }) => !estado.foraDaLista.includes(id) || estado.marcacoes[id],
  );
  if (grupo.aba === 'instancias') {
    const instancias = considerados.filter(ehInstancia);
    const disponiveis = instancias.filter((i) => estaDisponivel(i, estado, agora)).length;
    const vezes = grupo.itens.reduce(
      (soma, { id }) => soma + (estado.registros[id]?.vezes ?? 0),
      0,
    );
    return `${disponiveis} de ${instancias.length} disponíveis · ${formatarNumero(vezes)} registros`;
  }
  const bonus = estado.bonus[grupo.aba];
  const missoes = grupo.itens as Missao[];
  let cumpridas = 0;
  let expBase = 0;
  for (const missao of missoes) {
    const marcacao = estado.marcacoes[missao.id];
    if (!marcacao) continue;
    cumpridas++;
    expBase += calcularExp(missao, marcacao, bonus).base;
  }
  const progresso = `${cumpridas} de ${considerados.length}`;
  return missoes.some((missao) => missao.expBase)
    ? `${progresso} · ${formatarNumero(expBase)} de EXP base`
    : progresso;
}

function situacaoDaCaixa(ids: string[], marcacoes: Estado['marcacoes']): SituacaoDaCaixa {
  const marcados = ids.filter((id) => marcacoes[id]).length;
  if (!marcados) return false;
  return marcados === ids.length || 'mixed';
}

export function Quadro() {
  const cores = useCores();
  const telaLarga = useTelaLarga();
  const temPainel = useTemPainel();
  const margens = useSafeAreaInsets();
  const { estado, desfazer, mensagem, elenco, agora, carregado, falhaAoSalvar, executar } =
    useQuadro();
  const { aba, marcacoes, personagem } = estado;

  const [filtros, definirFiltros] = useState<Filtros>(SEM_FILTROS);
  const mudarFiltros = useCallback(
    (mudanca: Partial<Filtros>) => definirFiltros((atuais) => ({ ...atuais, ...mudanca })),
    [],
  );
  /** Muda a cada reset. Com o personagem, forma a chave para recriar os campos e apagar também o que só estava digitado. */
  const [versao, definirVersao] = useState(0);
  const chaveDosCampos = `${elenco.ativo}-${versao}`;
  const donoDosFiltros = `${elenco.ativo}-${aba}`;
  const [ultimoDono, definirUltimoDono] = useState(donoDosFiltros);
  if (ultimoDono !== donoDosFiltros) {
    definirUltimoDono(donoDosFiltros);
    definirFiltros(SEM_FILTROS);
  }

  // Digitar continua fluido enquanto a lista é refeita em segundo plano.
  const filtrosDaLista = useDeferredValue(filtros);
  const secoes = useMemo(
    () => montarSecoes(estado, filtrosDaLista, agora),
    [estado, filtrosDaLista, agora],
  );
  const idsNaLista = secoes.flatMap(({ itens }) => itens.map(({ id }) => id));

  const lista = useRef<SectionList<Missao | Instancia, Secao>>(null);
  const ultimaTocada = useRef<string | null>(null);
  /** O que `aoMarcar` precisa saber sem ser recriado, o que redesenharia todas as linhas. */
  const situacaoAtual = useRef({ secoes, marcacoes });
  useEffect(() => {
    situacaoAtual.current = { secoes, marcacoes };
  }, [secoes, marcacoes]);
  useEffect(() => {
    ultimaTocada.current = null;
    lista.current?.getScrollResponder()?.scrollTo({ y: 0, animated: false });
  }, [aba, elenco.ativo]);

  const aoMarcar = useCallback(
    (id: string, emIntervalo: boolean) => {
      const visiveis = situacaoAtual.current.secoes.flatMap(({ data }) =>
        data.map((item) => item.id),
      );
      const inicio = ultimaTocada.current ? visiveis.indexOf(ultimaTocada.current) : -1;
      const fim = visiveis.indexOf(id);
      const ids =
        emIntervalo && inicio >= 0
          ? visiveis.slice(Math.min(inicio, fim), Math.max(inicio, fim) + 1)
          : [id];
      ultimaTocada.current = id;
      executar({ tipo: 'marcar', ids, cumprida: !situacaoAtual.current.marcacoes[id] });
    },
    [executar],
  );

  if (!carregado) {
    return (
      <View style={[estilos.carregando, { backgroundColor: cores.opaco }]}>
        <ActivityIndicator color={cores.acento} aria-label="Carregando" />
      </View>
    );
  }

  const marcarTodos = (ids: string[]) =>
    executar({ tipo: 'marcar', ids, cumprida: situacaoDaCaixa(ids, marcacoes) !== true });

  const resetarTudo = () => {
    executar({ tipo: 'resetarTudo' });
    definirFiltros(SEM_FILTROS);
    definirVersao((atual) => atual + 1);
    ultimaTocada.current = null;
  };

  const hoje = inicioDoDia(diaDoJogo(agora));
  const desenharLinha = (item: Missao | Instancia, foraDaLista = false) => {
    const comuns = {
      foraDaLista,
      acessoLiberado: acessoLiberado(item, estado),
      foraDoNivel: !nivelPermite(item, personagem.nivel),
      telaLarga,
      executar,
    };
    if (!ehInstancia(item)) {
      return (
        <LinhaDeMissao
          {...comuns}
          missao={item}
          marcacao={marcacoes[item.id]}
          bonus={estado.bonus[item.aba]}
          mostrarPremium={estado.sinoPremium}
          aoMarcar={aoMarcar}
        />
      );
    }
    const volta = retornoDaInstancia(item, estado, agora);
    return (
      <LinhaDeInstancia
        {...comuns}
        instancia={item}
        registro={estado.registros[item.id]}
        liga={estado.liga}
        hoje={hoje}
        situacao={descreverSituacao(item, volta, personagem.nivel, agora)}
        emEspera={volta > 0}
        nivelDoPersonagem={personagem.nivel}
      />
    );
  };

  const desenharItem: SectionListRenderItem<Missao | Instancia, Secao> = ({ item }) =>
    desenharLinha(item);

  const temRegistros =
    Object.values(estado.registros).some(({ vezes }) => vezes) ||
    Object.keys(estado.liga).length > 0;
  const podeLimpar =
    aba === 'instancias' ? temRegistros : itensDaAba(aba).some(({ id }) => marcacoes[id]);

  const marcarTudo =
    aba !== 'instancias' && idsNaLista.length ? (
      <Botao
        titulo={
          situacaoDaCaixa(idsNaLista, marcacoes) === true
            ? 'Desmarcar toda a lista'
            : 'Marcar toda a lista'
        }
        aoPressionar={() => marcarTodos(idsNaLista)}
      />
    ) : null;

  const topo = (
    <>
      <Cabecalho
        key={`topo-${chaveDosCampos}`}
        elenco={elenco}
        estado={estado}
        executar={executar}
      />
      <Resumo
        key={`resumo-${chaveDosCampos}`}
        estado={estado}
        agora={agora}
        naLista={idsNaLista.length}
        executar={executar}
        mensagem={
          falhaAoSalvar
            ? 'Não consegui salvar neste aparelho.'
            : mensagem || 'Salvo neste aparelho.'
        }
      />
      <BarraDeFiltros
        key={`filtros-${chaveDosCampos}`}
        nomeDoPersonagem={nomeDoAtivo(elenco)}
        aoResetar={resetarTudo}
        estado={estado}
        agora={agora}
        filtros={filtros}
        mudarFiltros={mudarFiltros}
        podeDesfazer={desfazer[aba].length > 0}
        podeLimpar={podeLimpar}
        executar={executar}
      />
    </>
  );

  return (
    <View style={[estilos.tela, { backgroundColor: cores.opaco, paddingTop: margens.top }]}>
      <Paisagem />
      <View style={[estilos.tela, temPainel && estilos.ladoALado]}>
        {temPainel ? (
          <DentroDoPainel.Provider value>
            <Vidro role="complementary" style={[estilos.moldura, estilos.painel]}>
              <ScrollView keyboardShouldPersistTaps="handled">{topo}</ScrollView>
            </Vidro>
          </DentroDoPainel.Provider>
        ) : (
          <Vidro role="banner">{topo}</Vidro>
        )}
        <Vidro role="main" style={[estilos.tela, temPainel && estilos.moldura]}>
          {temPainel ? (
            <View style={[estilos.barraDaLista, { borderColor: cores.linha }]}>
              <Texto role="heading" aria-level={2} tamanho={22} titulo style={estilos.nomeDaAba}>
                {ABAS.find(({ id }) => id === aba)?.nome}
              </Texto>
              {marcarTudo}
              <AcoesDaLista
                estado={estado}
                buscando={!!filtros.busca}
                podeDesfazer={desfazer[aba].length > 0}
                podeLimpar={podeLimpar}
                executar={executar}
              />
            </View>
          ) : null}
          <SectionList
            key={`lista-${chaveDosCampos}`}
            ref={lista}
            sections={secoes}
            keyExtractor={({ id }) => id}
            renderItem={desenharItem}
            renderSectionHeader={({ section }) => {
              const ids = section.itens.map(({ id }) => id);
              const entrada = section.aberta ? ENTRADAS[section.grupo.id] : undefined;
              const acesso = section.grupo.itens[0]?.acesso;
              return (
                <>
                  <CabecalhoDeGrupo
                    nome={section.grupo.nome}
                    resumo={resumirGrupo(section, estado, agora)}
                    aberto={section.aberta}
                    aoAlternar={() => {
                      if (!filtros.busca) executar({ tipo: 'alternarGrupo', id: section.grupo.id });
                    }}
                    // O grupo todo, mesmo o que um filtro ou a busca esteja escondendo.
                    aoTirarOuVoltar={() =>
                      executar({
                        tipo: 'tirarDaLista',
                        ids: section.grupo.itens.map(({ id }) => id),
                      })
                    }
                    marcacao={
                      aba === 'instancias'
                        ? undefined
                        : {
                            situacao: situacaoDaCaixa(ids, marcacoes),
                            aoMarcar: () => marcarTodos(ids),
                          }
                    }
                  />
                  {entrada && !(acesso && personagem.acessos.includes(acesso)) ? (
                    <EntradaDaCaverna
                      caverna={section.grupo.nome}
                      entrada={entrada}
                      aoLiberar={
                        acesso ? () => executar({ tipo: 'alternarAcesso', acesso }) : undefined
                      }
                    />
                  ) : null}
                </>
              );
            }}
            ListHeaderComponent={
              <View style={estilos.indicacao}>
                <Texto style={estilos.frase}>{indicarConteudo(estado, agora)}</Texto>
                {temPainel ? null : marcarTudo}
                {aba === 'ilusao' ? (
                  <View style={estilos.agencia}>
                    <Texto>{`Agência: antes da primeira missão, fale com ${AGENTE_JOEL.onde}`}</Texto>
                    <BotaoDeMapa posicao={AGENTE_JOEL.posicao} />
                  </View>
                ) : null}
              </View>
            }
            ListEmptyComponent={
              <Texto style={estilos.vazia}>Nada encontrado com esses filtros.</Texto>
            }
            ListFooterComponent={
              <RodapeDaLista
                estado={estado}
                executar={executar}
                desenharForaDaLista={(item) => desenharLinha(item, true)}
              />
            }
            stickySectionHeadersEnabled
            initialNumToRender={20}
            keyboardShouldPersistTaps="handled"
            style={estilos.lista}
            contentContainerStyle={[estilos.conteudo, { paddingBottom: margens.bottom }]}
          />
        </Vidro>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  ladoALado: { flexDirection: 'row', gap: 16, padding: 16 },
  moldura: { borderWidth: 1, borderRadius: RAIO + 1, overflow: 'hidden' },
  painel: { width: LARGURA_DO_PAINEL },
  carregando: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  lista: { flex: 1 },
  conteudo: { width: '100%', paddingHorizontal: 16 },
  barraDaLista: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  nomeDaAba: { flex: 1 },
  indicacao: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  frase: { flex: 1, minWidth: 240 },
  agencia: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 8,
  },
  vazia: { paddingVertical: 24, textAlign: 'center' },
});
