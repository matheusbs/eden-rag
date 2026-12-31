import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { calcularExp } from '../dominio/experiencia';
import { contar, formatarNumero } from '../dominio/texto';
import type { Bonus, Marcacao, Missao } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { t, traduzirNome } from '../idioma/idioma';
import { Botao } from './Botao';
import { BotaoDeAcesso } from './BotaoDeAcesso';
import { BotaoDeMapa } from './BotaoDeMapa';
import { BotaoTirarOuVoltar } from './BotaoTirarOuVoltar';
import { CaixaDeMarcar } from './CaixaDeMarcar';
import { aoTeclarEspaco, segurouShift } from './teclado';
import { useCores } from './tema';
import { Texto } from './Texto';

export interface PropsDaLinhaDeMissao {
  missao: Missao;
  marcacao: Marcacao | undefined;
  bonus: Bonus;
  acessoLiberado: boolean;
  foraDoNivel: boolean;
  /** Está em “Não quero fazer”: mesmas colunas, sem poder marcar. */
  foraDaLista: boolean;
  mostrarPremium: boolean;
  telaLarga: boolean;
  /** `emIntervalo` marca tudo desde a última linha tocada. */
  aoMarcar: (id: string, emIntervalo: boolean) => void;
  executar: Executar;
}

function Recompensas({ missao, mostrarPremium }: { missao: Missao; mostrarPremium: boolean }) {
  const cores = useCores();
  const comuns = [
    ...(missao.moedas
      ? [contar(missao.moedas, 'Certificado de Missão', 'Certificados de Missão')]
      : []),
    ...(missao.recompensas ?? []),
  ];
  const premium = mostrarPremium ? (missao.recompensasPremium ?? []) : [];
  if (!comuns.length && !premium.length) return <Texto suave>{t('Só EXP')}</Texto>;
  return (
    <>
      {comuns.map((recompensa) => (
        <Texto key={recompensa}>{traduzirNome(recompensa)}</Texto>
      ))}
      {premium.map((recompensa) => (
        <Texto key={recompensa} style={{ color: cores.acento }}>
          {traduzirNome(recompensa)} (Premium)
        </Texto>
      ))}
    </>
  );
}

function Experiencia({
  missao,
  marcacao = 1,
  bonus,
}: Pick<PropsDaLinhaDeMissao, 'missao' | 'marcacao' | 'bonus'>) {
  if (!missao.expBase) {
    return (
      <Texto tamanho={13} suave>
        {t('sem EXP')}
      </Texto>
    );
  }
  const exp = calcularExp(missao, marcacao, bonus);
  return (
    <>
      <Texto forte style={estilos.aDireita}>
        {formatarNumero(exp.base)}
      </Texto>
      {exp.classe !== exp.base ? (
        <Texto tamanho={13} suave style={estilos.aDireita}>
          {exp.classe ? t('classe {0}', formatarNumero(exp.classe)) : t('só base')}
        </Texto>
      ) : null}
      {missao.aba === 'eden' || (missao.aba === 'ilusao' && missao.moedas) ? (
        <Texto tamanho={13} suave style={estilos.aDireita}>
          {missao.aba === 'eden'
            ? contar(missao.moedas, 'moeda', 'moedas')
            : contar(missao.moedas, 'pedra', 'pedras')}
        </Texto>
      ) : null}
    </>
  );
}

export const LinhaDeMissao = memo(function LinhaDeMissao({
  missao,
  marcacao,
  bonus,
  acessoLiberado,
  foraDoNivel,
  foraDaLista,
  mostrarPremium,
  telaLarga,
  aoMarcar,
  executar,
}: PropsDaLinhaDeMissao) {
  const cores = useCores();
  const { id, objetivos, detalhe, local, npc, posicao, acesso } = missao;
  const nome = traduzirNome(missao.nome);
  const ehDoEvento = missao.aba === 'evento';
  const coluna = telaLarga ? estilos.coluna : undefined;

  const entrada = ehDoEvento ? null : (
    <View style={telaLarga ? estilos.colunaLarga : estilos.entradaEstreita}>
      {/* Nas cavernas, o acesso é um só para o grupo e fica no título dele. */}
      {acesso && missao.aba !== 'ilusao' ? (
        <BotaoDeAcesso
          acesso={acesso}
          liberado={acessoLiberado}
          aoPressionar={() => executar({ tipo: 'alternarAcesso', acesso })}
        />
      ) : (
        <Texto suave={!telaLarga}>{npc ? traduzirNome(npc) : t('Acesso livre')}</Texto>
      )}
      {posicao ? <BotaoDeMapa posicao={posicao} /> : null}
    </View>
  );

  const conteudo = (
    <>
      {foraDaLista && !marcacao ? (
        <View style={estilos.semCaixa} />
      ) : (
        <CaixaDeMarcar marcada={!!marcacao} />
      )}
      <View style={[estilos.textos, telaLarga && estilos.emColunas]}>
        <View style={coluna}>
          <Texto forte style={marcacao && { color: cores.acento }}>
            {ehDoEvento ? t('Nv. {0} · {1}', missao.nivel, nome) : nome}
          </Texto>
        </View>
        <View style={coluna}>
          {objetivos?.map((objetivo) => (
            <Texto key={objetivo}>{traduzirNome(objetivo)}</Texto>
          ))}
          {detalhe ? (
            <Texto tamanho={13} suave>
              {traduzirNome(detalhe)}
            </Texto>
          ) : null}
          {ehDoEvento ? <Recompensas missao={missao} mostrarPremium={mostrarPremium} /> : null}
        </View>
        {ehDoEvento ? null : (
          <View style={coluna}>
            <Texto suave={!telaLarga}>{local && traduzirNome(local)}</Texto>
          </View>
        )}
      </View>
    </>
  );

  const marcavel = foraDaLista ? (
    <View style={[estilos.marcavel, !telaLarga && estilos.noTopo]}>{conteudo}</View>
  ) : (
    <Pressable
      role="checkbox"
      aria-checked={!!marcacao}
      aria-label={t('{0}, nível {1}', nome, missao.nivel)}
      onPress={(evento) => aoMarcar(id, segurouShift(evento))}
      onLongPress={() => aoMarcar(id, true)}
      {...aoTeclarEspaco((comShift) => aoMarcar(id, comShift))}
      style={[estilos.marcavel, !telaLarga && estilos.noTopo]}
    >
      {conteudo}
    </Pressable>
  );
  const dobro =
    missao.temModoHistoria && !foraDaLista ? (
      <Botao
        titulo="2×"
        descricao={t('EXP em dobro pelo Modo História: {0}', nome)}
        ligado={marcacao === 2}
        aoPressionar={() => executar({ tipo: 'alternarDobro', id })}
        style={estilos.dobro}
      />
    ) : null;
  const tirarOuVoltar = (
    <BotaoTirarOuVoltar
      foraDaLista={foraDaLista}
      descricao={`${foraDaLista ? t('Adicionar de volta') : t('Não quero fazer')}: ${nome}`}
      aoPressionar={() =>
        executar({ tipo: foraDaLista ? 'devolverParaLista' : 'tirarDaLista', ids: [id] })
      }
    />
  );
  const exp = <Experiencia missao={missao} marcacao={marcacao} bonus={bonus} />;
  const fundo = {
    borderColor: cores.linha,
    backgroundColor: marcacao ? cores.acentoLeve : 'transparent',
    opacity: foraDoNivel ? 0.6 : 1,
  };

  if (telaLarga) {
    return (
      <View style={[estilos.linha, estilos.tabela, fundo]}>
        <View style={estilos.principal}>{marcavel}</View>
        {entrada}
        <View style={estilos.exp}>{exp}</View>
        <View style={[estilos.acoes, missao.aba === 'eden' && estilos.acoesLargas]}>
          {dobro}
          {tirarOuVoltar}
        </View>
      </View>
    );
  }
  return (
    <View style={[estilos.linha, fundo]}>
      <View style={estilos.parteDeCima}>
        <View style={estilos.principal}>{marcavel}</View>
        <View style={estilos.expEstreita}>{exp}</View>
        {tirarOuVoltar}
      </View>
      {entrada || dobro ? (
        <View style={estilos.parteDeBaixo}>
          {entrada}
          {dobro}
        </View>
      ) : null}
    </View>
  );
});

const estilos = StyleSheet.create({
  linha: {
    borderBottomWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 8,
    // Sem isto, Shift + clique no navegador seleciona o texto das linhas.
    userSelect: 'none',
  },
  tabela: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  parteDeCima: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  /** Começa embaixo do nome, depois da caixa de marcar. */
  parteDeBaixo: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 34 },
  noTopo: { alignItems: 'flex-start' },
  principal: { flex: 3 },
  marcavel: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 },
  // Guarda o lugar da caixa, para as colunas baterem com as da lista.
  semCaixa: { width: 22 },
  textos: { flex: 1 },
  emColunas: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  coluna: { flex: 1 },
  colunaLarga: { flex: 1.1, alignItems: 'flex-start' },
  entradaEstreita: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 8,
  },
  exp: { width: 116, alignItems: 'flex-end' },
  expEstreita: { minWidth: 76, alignItems: 'flex-end' },
  aDireita: { textAlign: 'right' },
  acoes: { alignItems: 'center', gap: 2 },
  acoesLargas: { flexDirection: 'row', width: 82, justifyContent: 'flex-end' },
  dobro: { minHeight: 34, paddingHorizontal: 8 },
});
