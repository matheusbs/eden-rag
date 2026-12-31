import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { nomeDoAtivo } from '../dominio/elenco';
import { t } from '../idioma/idioma';
import { AbasDoPainel } from './AbasDoPainel';
import { BlocoDaLiga } from './BlocoDaLiga';
import { BotaoComConfirmacao } from './BotaoComConfirmacao';
import { CampoDeBusca } from './CampoDeBusca';
import { CamposDeBonus, descreverBonus } from './CamposDeBonus';
import { CamposDeFiltro } from './CamposDeFiltro';
import { Personagem } from './Personagem';
import { Resumo } from './Resumo';
import { Secao } from './Secao';
import { SeletorDeIdioma } from './SeletorDeIdioma';
import { LARGURA_DO_PAINEL, RAIO } from './tema';
import { Texto } from './Texto';
import type { PropsDoTopo } from './topo';
import { Vidro } from './Vidro';

/** No computador, tudo que controla a lista fica ao lado dela, em blocos. */
export function PainelLateral({
  elenco,
  estado,
  agora,
  abas,
  naLista,
  filtros,
  mudarFiltros,
  mensagem,
  falhaAoSalvar,
  aoResetar,
  executar,
}: PropsDoTopo) {
  const [bonusAberto, definirBonusAberto] = useState(false);
  const { aba, personagem } = estado;
  return (
    <Vidro role="complementary" style={estilos.painel}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <View style={estilos.topo}>
          <Texto role="heading" tamanho={30} titulo style={estilos.titulo}>
            Rag Quests Track
          </Texto>
          <SeletorDeIdioma curto />
        </View>
        <Secao titulo={t('Personagem')}>
          <Personagem elenco={elenco} estado={estado} aoResetar={aoResetar} executar={executar} />
        </Secao>
        <Secao
          titulo={t('Listas')}
          nota={personagem.nivel ? t('liberadas no nível {0}', personagem.nivel) : undefined}
        >
          <AbasDoPainel
            abas={abas}
            ativa={aba}
            aoEscolher={(escolhida) => executar({ tipo: 'mudarAba', aba: escolhida })}
          />
        </Secao>
        <Secao
          titulo={t('Progresso')}
          nota={
            falhaAoSalvar
              ? t('Não consegui salvar neste aparelho.')
              : mensagem || t('Salvo neste aparelho.')
          }
        >
          <Resumo estado={estado} agora={agora} naLista={naLista} executar={executar} />
        </Secao>
        <Secao titulo={t('Filtros')}>
          <CampoDeBusca busca={filtros.busca} aoBuscar={(busca) => mudarFiltros({ busca })} />
          <CamposDeFiltro
            estado={estado}
            filtros={filtros}
            mudarFiltros={mudarFiltros}
            executar={executar}
          />
        </Secao>
        {aba === 'instancias' ? (
          <Secao titulo={t('Liga dos Desbravadores')}>
            <BlocoDaLiga estado={estado} agora={agora} executar={executar} />
          </Secao>
        ) : (
          <Secao
            titulo={t('Bônus de EXP')}
            nota={descreverBonus(estado.bonus[aba])}
            aberta={bonusAberto}
            aoAlternar={() => definirBonusAberto(!bonusAberto)}
          >
            <CamposDeBonus key={aba} aba={aba} bonus={estado.bonus[aba]} executar={executar} />
          </Secao>
        )}
        <View style={estilos.resetar}>
          <BotaoComConfirmacao
            key={aba}
            titulo={t('Resetar tudo')}
            confirmacao={t('Apagar tudo de {0}', nomeDoAtivo(elenco))}
            aoConfirmar={aoResetar}
          />
        </View>
      </ScrollView>
    </Vidro>
  );
}

const estilos = StyleSheet.create({
  painel: {
    width: LARGURA_DO_PAINEL,
    borderWidth: 1,
    borderRadius: RAIO + 1,
    overflow: 'hidden',
  },
  topo: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8 },
  titulo: { flex: 1 },
  resetar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
  },
});
