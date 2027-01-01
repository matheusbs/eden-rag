import { Fragment, useState, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { GRUPOS, INSTANCIAS, LIGA } from '../dados/catalogo';
import { NOMES_DAS_PLACAS } from '../dominio/liga';
import { formatarDataEHora } from '../dominio/tempo';
import { contar, formatarNumero } from '../dominio/texto';
import type { Aba, Estado, Instancia, Missao } from '../dominio/tipos';
import type { Acao } from '../dominio/redutor';
import type { Executar } from '../estado/useQuadro';
import { idiomaAtual, t, traduzirNome } from '../idioma/idioma';
import { Botao } from './Botao';
import { CabecalhoDeGrupo } from './CabecalhoDeGrupo';
import { useCores } from './tema';
import { Texto } from './Texto';

const REGISTROS_VISIVEIS = 30;
const WIKI = 'https://browiki.org/wiki/';
const TABELA_DE_EXP = '/intro/guide?cate=3-35';
const SITE_OFICIAL = 'https://ro.gnjoyamericas.com/';
const BASE_DE_NOMES = 'https://ragnaplace.com/';

const AJUDA: Record<Aba, string[]> = {
  eden: [
    'As marcações desta aba zeram sozinhas às 4h (horário de Brasília).',
    '2×: ligue se foi a primeira vez pelo Modo História, que dobra a EXP. As missões de nível 130 a 190 não têm Modo História.',
  ],
  limite: [
    'As marcações desta aba zeram sozinhas às 4h; a missão semanal fica marcada por 7 dias.',
    'Acesso: Nillem leva aos Porões de Glastheim e a Rudus (Miado de Bala, pub_cat 85, 105). Para o 4º andar de Rudus, fale antes com Yulma (pub_cat 94, 43). Para o Salão dos Mortos e o Teatro em Ruínas, fale antes com o Velho Professor (moc_para01 14, 19).',
  ],
  ilusao: [
    'As marcações desta aba zeram sozinhas às 4h; a Purificação do Labirinto fica marcada por 7 dias.',
    'Agência Ilusional: depois de falar com Joel, pegue a missão com o agente de cada caverna.',
    'O nível de cada linha é o da missão: na Ilusão do Mar, a Agência e as missões de Kenna são no 2º andar e pedem nível 180.',
    'Labirinto: as recompensas são entregues por Silvano (prt_maze01 101, 25). Luanda: a história dos 10 Vórtex, que se faz uma vez só, não está na lista.',
  ],
  evento: [
    'As missões do evento só podem ser feitas uma vez, mesmo após renascer. O evento termina em 04/01/2027.',
    'As recompensas do Sino Premium se somam às do comum e são retroativas.',
  ],
  instancias: [
    'Ao terminar uma instância, preencha quanto ganhou do prêmio principal (opcional) e toque em Registrar. O campo guarda o último valor.',
    'As diárias, de 3 dias e semanais voltam às 4h (horário de Brasília). As por hora contam a partir do registro.',
    'Liga: os botões de cada instância são as missões de caça das placas. Com “Somar ao registrar” ligado, registrar marca a missão; quando há Fácil e Difícil, marque a que você fez.',
  ],
};

const AJUDA_DAS_MISSOES = [
  'Para marcar várias, toque na primeira e segure a última. No computador, também vale Shift + clique.',
  'Manual, servidor e biscoiteira se somam: +100% e +50% dão +150%. Valem para todas as listas. Às 4h, só o do servidor continua. O bônus da biscoiteira pode valer só para monstros: confira no jogo.',
  'Nível final: parte do nível no topo e da EXP atual, então use os valores de antes de entregar as missões. Soma o que foi marcado hoje em todas as listas, com a Liga. Até o nível 99, considera personagem renascido, menos nas classes expandidas.',
];

const FONTES: Record<Aba, { nome: string; pagina: string }[]> = {
  eden: [{ nome: 'Grupo do Éden', pagina: 'Grupo_do_%C3%89den' }],
  limite: [{ nome: 'Além do Limite', pagina: 'Al%C3%A9m_do_Limite' }],
  ilusao: [{ nome: 'Cavernas Ilusionais', pagina: 'Cavernas_Ilusionais' }],
  evento: [{ nome: 'Evento de Evolução', pagina: 'Evento_de_Evolu%C3%A7%C3%A3o' }],
  instancias: [
    { nome: 'Instâncias', pagina: 'Inst%C3%A2ncias' },
    { nome: 'Liga dos Desbravadores', pagina: 'Liga_dos_Desbravadores' },
  ],
};

interface PropsDoRodape {
  estado: Estado;
  executar: Executar;
  /** A mesma linha da lista, com as mesmas colunas, no lugar de um resumo. */
  desenharForaDaLista: (item: Missao | Instancia) => ReactNode;
}

function NaoQueroFazer({ estado, executar, desenharForaDaLista }: PropsDoRodape) {
  const cores = useCores();
  // Começa aberta para a pessoa ver para onde foi o que ela tirou da lista.
  const [aberta, definirAberta] = useState(true);
  const [recolhidos, definirRecolhidos] = useState<string[]>([]);
  const grupos = GRUPOS[estado.aba]
    .map(({ id, nome, itens }) => ({
      id,
      nome,
      itens: itens.filter((item) => estado.foraDaLista.includes(item.id)),
    }))
    .filter(({ itens }) => itens.length);
  const ids = grupos.flatMap(({ itens }) => itens.map(({ id }) => id));
  if (!ids.length) return null;
  return (
    <View style={[estilos.secao, { borderColor: cores.linha }]}>
      <Pressable
        role="button"
        aria-expanded={aberta}
        onPress={() => definirAberta(!aberta)}
        style={estilos.abrir}
      >
        <Texto tamanho={16} forte>
          {t('{0} Não quero fazer ({1})', aberta ? '▾' : '▸', ids.length)}
        </Texto>
      </Pressable>
      {aberta ? (
        <>
          <View style={estilos.item}>
            <Texto suave style={estilos.descricao}>
              {t(
                'Ficam fora da lista, das contagens e das sugestões, mesmo depois das 4h. O + traz de volta.',
              )}
            </Texto>
            <Botao
              titulo={t('Adicionar todas')}
              destaque
              aoPressionar={() => executar({ tipo: 'devolverParaLista', ids })}
            />
          </View>
          {grupos.map(({ id: idDoGrupo, nome, itens }) => {
            const recolhido = recolhidos.includes(idDoGrupo);
            return (
              <View key={idDoGrupo}>
                <CabecalhoDeGrupo
                  foraDaLista
                  nome={traduzirNome(nome)}
                  resumo={
                    estado.aba === 'instancias'
                      ? contar(itens.length, 'instância', 'instâncias')
                      : contar(itens.length, 'missão', 'missões')
                  }
                  aberto={!recolhido}
                  aoAlternar={() =>
                    definirRecolhidos(
                      recolhido
                        ? recolhidos.filter((id) => id !== idDoGrupo)
                        : [...recolhidos, idDoGrupo],
                    )
                  }
                  aoTirarOuVoltar={() =>
                    executar({ tipo: 'devolverParaLista', ids: itens.map(({ id }) => id) })
                  }
                />
                {recolhido
                  ? null
                  : itens.map((item) => (
                      <Fragment key={item.id}>{desenharForaDaLista(item)}</Fragment>
                    ))}
              </View>
            );
          })}
        </>
      ) : null}
    </View>
  );
}

interface LinhaDoHistorico {
  chave: string;
  horario: number;
  titulo: string;
  detalhe: string;
  apagar: Acao;
}

function montarHistorico({ registros, liga }: Estado): LinhaDoHistorico[] {
  const linhas: LinhaDoHistorico[] = [];
  for (const { id, nome, premio } of INSTANCIAS) {
    registros[id]?.historico.forEach(({ horario, ganho }, indice) => {
      linhas.push({
        chave: `${id}-${horario}-${indice}`,
        horario,
        titulo: traduzirNome(nome),
        detalhe: ganho ? `${formatarNumero(ganho)} ${traduzirNome(premio)}` : '',
        apagar: { tipo: 'apagarRegistro', id, horario },
      });
    });
  }
  for (const { id, placa, nome, moedas, exp } of LIGA) {
    liga[id]?.horarios.forEach((horario, indice) => {
      linhas.push({
        chave: `${id}-${horario}-${indice}`,
        horario,
        titulo: `${t(NOMES_DAS_PLACAS[placa])}: ${traduzirNome(nome)}`,
        detalhe: [contar(moedas, 'moeda', 'moedas'), exp ? `${formatarNumero(exp)} EXP` : '']
          .filter(Boolean)
          .join(' · '),
        apagar: { tipo: 'apagarRegistroDaLiga', id, horario },
      });
    });
  }
  return linhas.sort((a, b) => b.horario - a.horario).slice(0, REGISTROS_VISIVEIS);
}

function UltimosRegistros({ estado, executar }: { estado: Estado; executar: Executar }) {
  const cores = useCores();
  const linhas = montarHistorico(estado);
  return (
    <View style={estilos.secao}>
      <Texto role="heading" tamanho={18} forte>
        {t('Últimos registros')}
      </Texto>
      {linhas.length ? null : <Texto suave>{t('Nenhum registro ainda.')}</Texto>}
      {linhas.map(({ chave, horario, titulo, detalhe, apagar }) => (
        <View key={chave} style={[estilos.item, estilos.comLinha, { borderColor: cores.linha }]}>
          <View style={estilos.descricao}>
            <Texto>{titulo}</Texto>
            <Texto tamanho={13} suave>
              {[formatarDataEHora(horario), detalhe].filter(Boolean).join(' · ')}
            </Texto>
          </View>
          <Botao
            titulo="×"
            descricao={t('Apagar registro: {0}', titulo)}
            aoPressionar={() => executar(apagar)}
          />
        </View>
      ))}
    </View>
  );
}

export function RodapeDaLista({ estado, executar, desenharForaDaLista }: PropsDoRodape) {
  const cores = useCores();
  const { aba } = estado;
  const ajuda = aba === 'instancias' ? AJUDA[aba] : [...AJUDA_DAS_MISSOES, ...AJUDA[aba]];
  return (
    <View style={estilos.rodape}>
      <NaoQueroFazer
        key={aba}
        estado={estado}
        executar={executar}
        desenharForaDaLista={desenharForaDaLista}
      />
      {aba === 'instancias' ? <UltimosRegistros estado={estado} executar={executar} /> : null}
      <View style={estilos.ajuda}>
        <Texto suave>
          {t(
            'Para tirar da lista o que você não quer mais fazer, use o ✕ da linha. O ✕ do título tira o grupo inteiro.',
          )}
        </Texto>
        {ajuda.map((paragrafo) => (
          <Texto key={paragrafo} suave>
            {t(paragrafo)}
          </Texto>
        ))}
        <Texto suave>
          {t('Dados do bROWiki, em 30/12/2026:')}{' '}
          {FONTES[aba].map(({ nome, pagina }, indice) => (
            <Texto
              key={pagina}
              role="link"
              onPress={() => void Linking.openURL(WIKI + pagina)}
              style={{ color: cores.acento }}
            >
              {indice ? `, ${t(nome)}` : t(nome)}
            </Texto>
          ))}
          {aba === 'instancias' ? null : (
            <>
              {t('. EXP por nível: ')}
              <Texto
                role="link"
                onPress={() => void Linking.openURL(SITE_OFICIAL + idiomaAtual() + TABELA_DE_EXP)}
                style={{ color: cores.acento }}
              >
                {t('site oficial')}
              </Texto>
            </>
          )}
          {t('. Nomes em inglês e espanhol: ')}
          <Texto
            role="link"
            onPress={() => void Linking.openURL(BASE_DE_NOMES)}
            style={{ color: cores.acento }}
          >
            RagnaPlace
          </Texto>
        </Texto>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  rodape: { paddingTop: 24, paddingBottom: 40, gap: 24 },
  secao: { gap: 6 },
  abrir: { minHeight: 44, justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  comLinha: { borderTopWidth: 1 },
  descricao: { flex: 1 },
  ajuda: { gap: 10 },
});
