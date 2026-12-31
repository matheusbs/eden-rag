import { memo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { cacadasDaInstancia, trocasDaInstancia } from '../dados/catalogo';
import { feitaHoje, NOMES_DAS_PLACAS } from '../dominio/liga';
import { descreverRetorno } from '../dominio/tempo';
import { contar, formatarNumero } from '../dominio/texto';
import type { Estado, Instancia, ItemDaLiga, RegistroDeInstancia } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { t, traduzirNome } from '../idioma/idioma';
import { Botao } from './Botao';
import { BotaoDeAcesso } from './BotaoDeAcesso';
import { BotaoTirarOuVoltar } from './BotaoTirarOuVoltar';
import { FONTES, RAIO, useCores } from './tema';
import { Texto } from './Texto';

function descreverCacada({ placa, nome, observacao, moedas, exp, nivelMinimo }: ItemDaLiga) {
  return [
    t(NOMES_DAS_PLACAS[placa]),
    traduzirNome(observacao ? `${nome} (${observacao})` : nome),
    contar(moedas, 'moeda', 'moedas'),
    `${formatarNumero(exp)} EXP`,
    ...(nivelMinimo ? [t('Nv. {0}+', nivelMinimo)] : []),
  ].join(' · ');
}

export interface PropsDaLinhaDeInstancia {
  instancia: Instancia;
  registro: RegistroDeInstancia | undefined;
  liga: Estado['liga'];
  /** Horário do início do dia do jogo: muda uma vez por dia, então não redesenha à toa. */
  hoje: number;
  situacao: string;
  emEspera: boolean;
  acessoLiberado: boolean;
  nivelDoPersonagem: number;
  foraDoNivel: boolean;
  /** Está em “Não quero fazer”: mesmas colunas, sem poder marcar. */
  foraDaLista: boolean;
  telaLarga: boolean;
  executar: Executar;
}

export const LinhaDeInstancia = memo(function LinhaDeInstancia({
  instancia,
  registro,
  liga,
  hoje,
  situacao,
  emEspera,
  acessoLiberado,
  nivelDoPersonagem,
  foraDoNivel,
  foraDaLista,
  telaLarga,
  executar,
}: PropsDaLinhaDeInstancia) {
  const cores = useCores();
  /** Só existe enquanto a pessoa digita; depois de registrar, volta a mostrar o último ganho. */
  const [rascunho, definirRascunho] = useState<string | null>(null);
  const [trocasAbertas, definirTrocasAbertas] = useState(false);
  const { id, nivel, episodio, modo, consumivel, acesso } = instancia;
  const nome = traduzirNome(instancia.nome);
  const premio = traduzirNome(instancia.premio);
  const cacadas = cacadasDaInstancia(id);
  const trocas = trocasDaInstancia(id);
  const disponivel = !emEspera && !foraDoNivel;
  const detalhes = [
    episodio && t('EP {0}', episodio),
    modo && traduzirNome(modo),
    consumivel && t('Requer {0}', traduzirNome(consumivel)),
  ].filter(Boolean);

  const registrar = () => {
    executar({ tipo: 'registrar', id, ganho: Number(rascunho ?? registro?.ultimoGanho ?? 0) });
    definirRascunho(null);
  };

  const tirarOuVoltar = (
    <BotaoTirarOuVoltar
      foraDaLista={foraDaLista}
      descricao={`${foraDaLista ? t('Adicionar de volta') : t('Não quero fazer')}: ${nome}`}
      aoPressionar={() =>
        executar({ tipo: foraDaLista ? 'devolverParaLista' : 'tirarDaLista', ids: [id] })
      }
    />
  );

  return (
    <View
      style={[
        estilos.linha,
        {
          borderColor: cores.linha,
          backgroundColor: emEspera ? cores.acentoLeve : 'transparent',
          opacity: foraDoNivel ? 0.6 : 1,
        },
      ]}
    >
      <View style={[estilos.dados, telaLarga && estilos.emColunas]}>
        <View style={telaLarga ? estilos.colunaDoNome : estilos.nomeEstreito}>
          <Texto forte suave={emEspera}>
            {t('{0} · Nv. {1}', nome, nivel)}
          </Texto>
          {detalhes.length ? (
            <Texto tamanho={13} suave>
              {detalhes.join(' · ')}
            </Texto>
          ) : null}
          {acesso ? (
            <BotaoDeAcesso
              acesso={acesso}
              liberado={acessoLiberado}
              aoPressionar={() => executar({ tipo: 'alternarAcesso', acesso })}
            />
          ) : null}
        </View>
        <View style={telaLarga ? estilos.coluna : estilos.lado}>
          <Texto>{descreverRetorno(instancia)}</Texto>
          <Texto
            tamanho={13}
            forte={disponivel}
            style={{ color: disponivel ? cores.acento : cores.suave }}
          >
            {situacao}
          </Texto>
        </View>
        <View style={telaLarga ? estilos.coluna : estilos.lado}>
          <Texto>{premio}</Texto>
          {registro?.vezes ? (
            <Texto tamanho={13} suave>
              {contar(registro.vezes, 'vez', 'vezes')}
              {registro.totalGanho ? t(' · total {0}', formatarNumero(registro.totalGanho)) : ''}
            </Texto>
          ) : null}
        </View>
        {telaLarga ? null : <View style={estilos.noCanto}>{tirarOuVoltar}</View>}
        <View style={[estilos.registro, telaLarga && estilos.registroNaColuna]}>
          {instancia.premioContavel && !foraDaLista ? (
            <TextInput
              aria-label={t('Ganho por vez em {0}', nome)}
              value={rascunho ?? (registro?.ultimoGanho ? String(registro.ultimoGanho) : '')}
              onChangeText={(texto) => definirRascunho(texto.replace(/\D/g, ''))}
              onSubmitEditing={registrar}
              placeholder={premio === 'EXP' ? 'EXP' : t('Qtd.')}
              placeholderTextColor={cores.suave}
              keyboardType="number-pad"
              maxLength={12}
              style={[
                estilos.ganho,
                !telaLarga && estilos.ganhoEstreito,
                {
                  color: cores.texto,
                  borderColor: cores.borda,
                  backgroundColor: cores.campo,
                },
              ]}
            />
          ) : null}
          {foraDaLista ? null : (
            <Botao
              titulo={t('Registrar')}
              descricao={t('Registrar {0}', nome)}
              destaque
              aoPressionar={registrar}
            />
          )}
          {telaLarga ? tirarOuVoltar : null}
        </View>
      </View>
      {foraDaLista
        ? cacadas.map((cacada) => (
            <Texto key={cacada.id} tamanho={13} suave>
              {descreverCacada(cacada)}
            </Texto>
          ))
        : null}
      {cacadas.length && !foraDaLista ? (
        <View style={estilos.liga}>
          {cacadas.map((cacada) => (
            <Botao
              key={cacada.id}
              titulo={descreverCacada(cacada)}
              ligado={feitaHoje(cacada, liga, hoje)}
              desativado={!!nivelDoPersonagem && nivelDoPersonagem < cacada.nivelMinimo}
              aoPressionar={() => executar({ tipo: 'alternarCacada', id: cacada.id })}
            />
          ))}
        </View>
      ) : null}
      {trocas.length && !foraDaLista ? (
        <View>
          <Pressable
            role="button"
            aria-expanded={trocasAbertas}
            onPress={() => definirTrocasAbertas(!trocasAbertas)}
            style={estilos.abrirTrocas}
          >
            <Texto tamanho={13} suave forte>
              {t('{0} Trocar itens por moedas ({1})', trocasAbertas ? '▾' : '▸', trocas.length)}
            </Texto>
          </Pressable>
          {trocasAbertas ? (
            <View style={estilos.liga}>
              {trocas.map((troca) => {
                const vezes = liga[troca.id]?.vezes;
                return (
                  <Botao
                    key={troca.id}
                    titulo={`${traduzirNome(troca.nome)} · ${contar(troca.moedas, 'moeda', 'moedas')}${vezes ? ` · ${vezes}×` : ''}`}
                    aoPressionar={() => executar({ tipo: 'trocarItem', id: troca.id })}
                  />
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
});

const estilos = StyleSheet.create({
  linha: { borderBottomWidth: 1, paddingVertical: 8, paddingHorizontal: 8, gap: 6 },
  dados: { gap: 4 },
  emColunas: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  colunaDoNome: { flex: 1.3 },
  coluna: { flex: 1 },
  /** No celular, o par fica na mesma linha. */
  lado: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 8 },
  nomeEstreito: { paddingRight: 40 },
  ganhoEstreito: { flexGrow: 1 },
  registro: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  registroNaColuna: { justifyContent: 'flex-end', minWidth: 216 },
  // No celular, o ✕ fica no canto de cima, como nas missões.
  noCanto: { position: 'absolute', top: 0, right: 0 },
  ganho: {
    width: 84,
    minHeight: 40,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderRadius: RAIO,
    fontFamily: FONTES.texto,
    fontSize: 16,
  },
  liga: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  abrirTrocas: { minHeight: 32, justifyContent: 'center' },
});
