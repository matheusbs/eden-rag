import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { percentuaisDeBonus } from '../dominio/experiencia';
import { indicarConteudo } from '../dominio/indicacao';
import { contarFiltros } from '../dominio/listagem';
import { t } from '../idioma/idioma';
import { BlocoDaLiga } from './BlocoDaLiga';
import { Botao } from './Botao';
import { CampoDeBusca } from './CampoDeBusca';
import { CamposDeBonus } from './CamposDeBonus';
import { CamposDeFiltro } from './CamposDeFiltro';
import { Folha } from './Folha';
import { Personagem } from './Personagem';
import { BarraDeProgresso, Resumo, resumirAba } from './Resumo';
import { useCores, useTelaLarga } from './tema';
import { Texto } from './Texto';
import type { PropsDoTopo } from './topo';
import { Vidro } from './Vidro';

/** No celular e no tablet, só o essencial fica fixo: o resto abre quando for usado. */
export function TopoCompacto({
  elenco,
  estado,
  agora,
  naLista,
  filtros,
  mudarFiltros,
  falhaAoSalvar,
  aoResetar,
  executar,
}: PropsDoTopo) {
  const cores = useCores();
  const telaLarga = useTelaLarga();
  const [folha, definirFolha] = useState<'filtros' | 'extra' | null>(null);
  const [detalhado, definirDetalhado] = useState(false);
  const fechar = () => definirFolha(null);
  const { aba } = estado;
  const { emUmaLinha, progresso, descricao } = resumirAba(estado, agora);
  const quantosFiltros = contarFiltros(filtros);
  const bonus = aba === 'instancias' ? undefined : estado.bonus[aba];
  const percentuais = bonus && percentuaisDeBonus(bonus);
  const maiorBonus = percentuais ? Math.max(percentuais.base, percentuais.classe) : 0;

  return (
    <Vidro role="banner" style={[estilos.topo, { borderColor: cores.linha }]}>
      {/* Lado a lado quando cabe: com o celular deitado, sobra pouca altura para a lista. */}
      <View style={telaLarga ? estilos.ladoALado : estilos.empilhados}>
        <View style={[estilos.empilhados, telaLarga && estilos.metade]}>
          <Personagem elenco={elenco} estado={estado} aoResetar={aoResetar} executar={executar} />
        </View>
        <View style={[estilos.linha, telaLarga && estilos.metade]}>
          <CampoDeBusca busca={filtros.busca} aoBuscar={(busca) => mudarFiltros({ busca })} />
          <Botao
            titulo={quantosFiltros ? t('Filtros ({0})', quantosFiltros) : t('Filtros')}
            ligado={quantosFiltros > 0}
            aoPressionar={() => definirFolha('filtros')}
          />
          <Botao
            titulo={bonus ? (maiorBonus ? t('Bônus +{0}%', maiorBonus) : t('Bônus')) : t('Liga')}
            ligado={maiorBonus > 0}
            aoPressionar={() => definirFolha('extra')}
          />
        </View>
      </View>
      <Pressable
        role="button"
        aria-expanded={detalhado}
        aria-label={t('Progresso: {0}', descricao)}
        onPress={() => definirDetalhado(!detalhado)}
        style={estilos.resumo}
      >
        <View style={estilos.numeros}>
          {emUmaLinha.map((parte, indice) => (
            <Texto
              key={indice}
              forte={indice < 2}
              style={indice === 2 && { color: cores.ouro }}
              numberOfLines={1}
            >
              {parte}
            </Texto>
          ))}
          <Texto suave>{detalhado ? '▴' : '▾'}</Texto>
        </View>
        <BarraDeProgresso progresso={progresso} descricao={descricao} />
      </Pressable>
      {falhaAoSalvar ? (
        <Texto aria-live="polite" forte style={{ color: cores.perigo }}>
          {t('Não consegui salvar neste aparelho.')}
        </Texto>
      ) : null}
      {detalhado ? (
        <>
          <Resumo estado={estado} agora={agora} naLista={naLista} executar={executar} />
          <Texto suave>{indicarConteudo(estado, agora)}</Texto>
        </>
      ) : null}

      <Folha aberta={folha === 'filtros'} titulo={t('Filtros')} aoFechar={fechar}>
        <CamposDeFiltro
          estado={estado}
          filtros={filtros}
          mudarFiltros={mudarFiltros}
          executar={executar}
        />
        <Texto suave>{t('{0} na lista', naLista)}</Texto>
      </Folha>
      <Folha
        aberta={folha === 'extra'}
        titulo={bonus ? t('Bônus de EXP') : t('Liga dos Desbravadores')}
        aoFechar={fechar}
      >
        {aba === 'instancias' ? (
          <BlocoDaLiga estado={estado} agora={agora} executar={executar} />
        ) : (
          <CamposDeBonus key={aba} aba={aba} bonus={estado.bonus[aba]} executar={executar} />
        )}
      </Folha>
    </Vidro>
  );
}

const estilos = StyleSheet.create({
  topo: { gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1 },
  empilhados: { gap: 8 },
  ladoALado: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  metade: { flex: 1 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  resumo: { gap: 6, paddingVertical: 4 },
  numeros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: 10,
  },
});
