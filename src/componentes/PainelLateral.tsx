import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { nomeDoAtivo } from '../dominio/elenco';
import { AbasDoPainel } from './AbasDoPainel';
import { BlocoDaLiga } from './BlocoDaLiga';
import { BotaoComConfirmacao } from './BotaoComConfirmacao';
import { CampoDeBusca } from './CampoDeBusca';
import { CamposDeBonus, descreverBonus } from './CamposDeBonus';
import { CamposDeFiltro } from './CamposDeFiltro';
import { Personagem } from './Personagem';
import { Resumo } from './Resumo';
import { Secao } from './Secao';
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
        <Texto role="heading" tamanho={30} titulo style={estilos.titulo}>
          Rag Quests Track
        </Texto>
        <Secao titulo="Personagem">
          <Personagem elenco={elenco} estado={estado} aoResetar={aoResetar} executar={executar} />
        </Secao>
        <Secao
          titulo="Listas"
          nota={personagem.nivel ? `liberadas no nível ${personagem.nivel}` : undefined}
        >
          <AbasDoPainel
            abas={abas}
            ativa={aba}
            aoEscolher={(escolhida) => executar({ tipo: 'mudarAba', aba: escolhida })}
          />
        </Secao>
        <Secao
          titulo="Progresso"
          nota={
            falhaAoSalvar
              ? 'Não consegui salvar neste aparelho.'
              : mensagem || 'Salvo neste aparelho.'
          }
        >
          <Resumo estado={estado} agora={agora} naLista={naLista} executar={executar} />
        </Secao>
        <Secao titulo="Filtros">
          <CampoDeBusca busca={filtros.busca} aoBuscar={(busca) => mudarFiltros({ busca })} />
          <CamposDeFiltro
            estado={estado}
            filtros={filtros}
            mudarFiltros={mudarFiltros}
            executar={executar}
          />
        </Secao>
        {aba === 'instancias' ? (
          <Secao titulo="Liga dos Desbravadores">
            <BlocoDaLiga estado={estado} agora={agora} executar={executar} />
          </Secao>
        ) : (
          <Secao
            titulo="Bônus de EXP"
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
            titulo="Resetar tudo"
            confirmacao={`Apagar tudo de ${nomeDoAtivo(elenco)}`}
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
  titulo: { paddingHorizontal: 16, paddingVertical: 8 },
  resetar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
  },
});
