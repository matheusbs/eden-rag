import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { GRUPOS, INSTANCIAS, LIGA } from '../dados/catalogo';
import { NOMES_DAS_PLACAS } from '../dominio/liga';
import { ehInstancia } from '../dominio/listagem';
import { formatarDataEHora } from '../dominio/tempo';
import { contar, formatarNumero } from '../dominio/texto';
import type { Aba, Estado } from '../dominio/tipos';
import type { Acao } from '../dominio/redutor';
import type { Executar } from '../estado/useQuadro';
import { Botao } from './Botao';
import { useCores } from './tema';
import { Texto } from './Texto';

const REGISTROS_VISIVEIS = 30;
const WIKI = 'https://browiki.org/wiki/';
const TABELA_DE_EXP = 'https://ro.gnjoyamericas.com/pt/intro/guide?cate=3-35';

const AJUDA: Record<Aba, string[]> = {
  eden: [
    'As marcações e os bônus desta aba zeram sozinhos às 4h (horário de Brasília).',
    '2×: ligue se foi a primeira vez pelo Modo História, que dobra a EXP. As missões de nível 130 a 190 não têm Modo História.',
  ],
  limite: [
    'As marcações e os bônus desta aba zeram sozinhos às 4h; a missão semanal fica marcada por 7 dias.',
    'Acesso: Nillem leva aos Porões de Glastheim e a Rudus (Miado de Bala, pub_cat 85, 105). Para o 4º andar de Rudus, fale antes com Yulma (pub_cat 94, 43). Para o Salão dos Mortos e o Teatro em Ruínas, fale antes com o Velho Professor (moc_para01 14, 19).',
  ],
  ilusao: [
    'As marcações e os bônus desta aba zeram sozinhos às 4h; a Purificação do Labirinto fica marcada por 7 dias.',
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
  'Manual, servidor e biscoiteira se somam: +100% e +50% dão +150%. O bônus da biscoiteira pode valer só para monstros: confira no jogo.',
  'Nível final: parte do nível no topo e da EXP atual, então use os valores de antes de entregar as missões. Soma só as marcadas desta aba. Até o nível 99, considera personagem renascido, menos nas classes expandidas.',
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

function NaoQueroFazer({ estado, executar }: { estado: Estado; executar: Executar }) {
  const cores = useCores();
  // Começa aberta para a pessoa ver para onde foi o que ela tirou da lista.
  const [aberta, definirAberta] = useState(true);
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
        <Texto tamanho={16} forte>{`${aberta ? '▾' : '▸'} Não quero fazer (${ids.length})`}</Texto>
      </Pressable>
      {aberta ? (
        <>
          <View style={estilos.item}>
            <Texto suave style={estilos.descricao}>
              Ficam fora da lista, das contagens e das sugestões, mesmo depois das 4h.
            </Texto>
            <Botao
              titulo="Adicionar todas"
              destaque
              aoPressionar={() => executar({ tipo: 'devolverParaLista', ids })}
            />
          </View>
          {grupos.map(({ id: idDoGrupo, nome, itens }) => (
            <View key={idDoGrupo}>
              <View style={[estilos.item, estilos.comLinha, { borderColor: cores.linha }]}>
                <Texto forte style={estilos.descricao}>{`${nome} (${itens.length})`}</Texto>
                {itens.length > 1 ? (
                  <Botao
                    titulo="Adicionar grupo"
                    descricao={`Adicionar o grupo de volta: ${nome}`}
                    destaque
                    aoPressionar={() =>
                      executar({ tipo: 'devolverParaLista', ids: itens.map(({ id }) => id) })
                    }
                  />
                ) : null}
              </View>
              {itens.map((item) => (
                <View key={item.id} style={[estilos.item, estilos.comLinha, { borderColor: cores.linha }]}>
                  <View style={estilos.descricao}>
                    <Texto>{item.nome}</Texto>
                    <Texto tamanho={13} suave>
                      {[
                        `Nv. ${item.nivel}`,
                        ehInstancia(item) ? item.premio : item.local,
                        !ehInstancia(item) && item.expBase
                          ? `${formatarNumero(item.expBase)} EXP base`
                          : undefined,
                        estado.marcacoes[item.id] ? 'já marcada como feita' : undefined,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Texto>
                  </View>
                  <Botao
                    titulo="Adicionar"
                    descricao={`Adicionar de volta: ${item.nome}`}
                    destaque
                    aoPressionar={() => executar({ tipo: 'devolverParaLista', ids: [item.id] })}
                  />
                </View>
              ))}
            </View>
          ))}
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
        titulo: nome,
        detalhe: ganho ? `${formatarNumero(ganho)} ${premio}` : '',
        apagar: { tipo: 'apagarRegistro', id, horario },
      });
    });
  }
  for (const { id, placa, nome, moedas, exp } of LIGA) {
    liga[id]?.horarios.forEach((horario, indice) => {
      linhas.push({
        chave: `${id}-${horario}-${indice}`,
        horario,
        titulo: `${NOMES_DAS_PLACAS[placa]}: ${nome}`,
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
        Últimos registros
      </Texto>
      {linhas.length ? null : <Texto suave>Nenhum registro ainda.</Texto>}
      {linhas.map(({ chave, horario, titulo, detalhe, apagar }) => (
        <View key={chave} style={[estilos.item, estilos.comLinha, { borderColor: cores.linha }]}>
          <View style={estilos.descricao}>
            <Texto>{titulo}</Texto>
            <Texto tamanho={13} suave>
              {[formatarDataEHora(horario), detalhe].filter(Boolean).join(' · ')}
            </Texto>
          </View>
          <Botao titulo="×" descricao={`Apagar registro: ${titulo}`} aoPressionar={() => executar(apagar)} />
        </View>
      ))}
    </View>
  );
}

export function RodapeDaLista({ estado, executar }: { estado: Estado; executar: Executar }) {
  const cores = useCores();
  const { aba } = estado;
  const ajuda = aba === 'instancias' ? AJUDA[aba] : [...AJUDA_DAS_MISSOES, ...AJUDA[aba]];
  return (
    <View style={estilos.rodape}>
      <NaoQueroFazer key={aba} estado={estado} executar={executar} />
      {aba === 'instancias' ? <UltimosRegistros estado={estado} executar={executar} /> : null}
      <View style={estilos.ajuda}>
        <Texto suave>
          Para tirar da lista o que você não quer mais fazer, use o ✕ da linha. O ✕ do título tira
          o grupo inteiro.
        </Texto>
        {ajuda.map((paragrafo) => (
          <Texto key={paragrafo} suave>
            {paragrafo}
          </Texto>
        ))}
        <Texto suave>
          Dados do bROWiki, em 30/12/2026:{' '}
          {FONTES[aba].map(({ nome, pagina }, indice) => (
            <Texto
              key={pagina}
              role="link"
              onPress={() => void Linking.openURL(WIKI + pagina)}
              style={{ color: cores.carimbo }}
            >
              {indice ? `, ${nome}` : nome}
            </Texto>
          ))}
          {aba === 'instancias' ? null : (
            <>
              {'. EXP por nível: '}
              <Texto
                role="link"
                onPress={() => void Linking.openURL(TABELA_DE_EXP)}
                style={{ color: cores.carimbo }}
              >
                site oficial
              </Texto>
            </>
          )}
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
