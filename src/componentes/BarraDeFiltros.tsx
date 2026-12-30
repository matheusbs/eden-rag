import { useContext } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { MISSOES } from '../dados/catalogo';
import { NOMES_DAS_PLACAS, resumirLiga, TOTAL_DE_CACADAS } from '../dominio/liga';
import {
  SEM_FILTROS,
  type FiltroDaLiga,
  type FiltroDeRetorno,
  type Filtros,
  type Ordem,
} from '../dominio/listagem';
import { contar, formatarNumero } from '../dominio/texto';
import type { Aba, AbaDeMissao, Estado, FiltroDePersonagem } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { AcoesDaLista } from './AcoesDaLista';
import { BonusDeExp } from './BonusDeExp';
import { Botao } from './Botao';
import { BotaoComConfirmacao } from './BotaoComConfirmacao';
import { Faixa } from './Faixa';
import { Secao } from './Secao';
import { Seletor, type Opcao } from './Seletor';
import { DentroDoPainel, FONTES, RAIO, useAlturaDoControle, useCores } from './tema';
import { Texto } from './Texto';

const FAIXAS: Partial<Record<Aba, { valor: string; nome: string }[]>> = {
  eden: [
    { valor: '', nome: 'Todas as faixas' },
    { valor: '100', nome: 'Nv. 100 a 110' },
    { valor: '120', nome: 'Nv. 120 a 140' },
    { valor: '130', nome: 'Nv. 130 a 190' },
  ],
  ilusao: [
    { valor: '', nome: 'Todas as missões' },
    { valor: 'agencia', nome: 'Agência Ilusional' },
    { valor: 'caverna', nome: 'Da caverna' },
  ],
};
const ORDENS: Opcao<Ordem>[] = [
  { valor: 'padrao', nome: 'Ordem do wiki' },
  { valor: 'exp', nome: 'Maior EXP' },
  { valor: 'nome', nome: 'Nome' },
  { valor: 'local', nome: 'Local' },
  { valor: 'npc', nome: 'NPC' },
];
const RETORNOS: Opcao<FiltroDeRetorno>[] = [
  { valor: '', nome: 'Todos os retornos' },
  { valor: 'diario', nome: 'Diário' },
  { valor: 'dias', nome: '3 dias' },
  { valor: 'semanal', nome: 'Semanal' },
  { valor: 'horas', nome: 'Por hora' },
];
const FILTROS_DA_LIGA: Opcao<FiltroDaLiga>[] = [
  { valor: '', nome: 'Liga: tudo' },
  { valor: 'pendente', nome: 'Liga pendente hoje' },
  ...(Object.keys(NOMES_DAS_PLACAS) as (keyof typeof NOMES_DAS_PLACAS)[]).map((placa) => ({
    valor: placa,
    nome: NOMES_DAS_PLACAS[placa],
  })),
];
const FILTROS_DO_PERSONAGEM: Opcao<FiltroDePersonagem>[] = [
  { valor: 'tudo', nome: 'Todos os níveis' },
  { valor: 'nivel', nome: 'Do meu nível' },
  { valor: 'nivelComAcesso', nome: 'Do meu nível, com acesso' },
];
const LOCAIS = Object.fromEntries(
  Object.entries(MISSOES).map(([aba, missoes]) => {
    const locais = [...new Set(missoes.flatMap(({ local }) => (local ? [local] : [])))];
    return [
      aba,
      [
        { valor: '', nome: 'Todos os locais' },
        ...locais.map((local) => ({ valor: local, nome: local })),
      ],
    ];
  }),
) as Record<AbaDeMissao, Opcao<string>[]>;

interface Props {
  estado: Estado;
  agora: number;
  filtros: Filtros;
  mudarFiltros: (mudanca: Partial<Filtros>) => void;
  podeDesfazer: boolean;
  podeLimpar: boolean;
  nomeDoPersonagem: string;
  aoResetar: () => void;
  executar: Executar;
}

export function BarraDeFiltros({
  estado,
  agora,
  filtros,
  mudarFiltros,
  podeDesfazer,
  podeLimpar,
  nomeDoPersonagem,
  aoResetar,
  executar,
}: Props) {
  const cores = useCores();
  const altura = useAlturaDoControle();
  const noPainel = useContext(DentroDoPainel);
  const { aba, personagem } = estado;
  const temMissoes = aba !== 'instancias';
  const faixas = FAIXAS[aba];
  const temFiltro = (Object.keys(SEM_FILTROS) as (keyof Filtros)[]).some(
    (chave) => filtros[chave] !== SEM_FILTROS[chave],
  );
  const liga = temMissoes ? undefined : resumirLiga(estado.liga, agora);

  const busca = (
    <TextInput
      role="searchbox"
      aria-label="Buscar"
      value={filtros.busca}
      onChangeText={(busca) => mudarFiltros({ busca })}
      placeholder="Buscar missão, monstro ou item"
      placeholderTextColor={cores.suave}
      maxLength={60}
      autoCorrect={false}
      style={[
        estilos.busca,
        {
          minHeight: altura,
          color: cores.texto,
          borderColor: cores.borda,
          backgroundColor: cores.campo,
        },
      ]}
    />
  );
  const resetar = (
    <BotaoComConfirmacao
      key={aba}
      titulo="Resetar tudo"
      confirmacao={`Apagar tudo de ${nomeDoPersonagem}`}
      aoConfirmar={aoResetar}
    />
  );
  return (
    <View style={noPainel ? undefined : [estilos.barra, { borderColor: cores.linha }]}>
      <Secao titulo="Filtros">
        {noPainel ? busca : null}
        <Faixa>
          {noPainel ? null : busca}
          {faixas && noPainel ? (
            <Seletor
              descricao="Faixa"
              valor={filtros.faixa}
              opcoes={faixas}
              aoEscolher={(faixa) => mudarFiltros({ faixa })}
            />
          ) : null}
          {noPainel
            ? null
            : faixas?.map(({ valor, nome }) => (
                <Botao
                  key={valor}
                  titulo={nome}
                  ligado={filtros.faixa === valor}
                  aoPressionar={() => mudarFiltros({ faixa: valor })}
                />
              ))}
          {aba === 'eden' || aba === 'limite' ? (
            <>
              <Seletor
                descricao="Local"
                valor={filtros.local}
                opcoes={LOCAIS[aba]}
                aoEscolher={(local) => mudarFiltros({ local })}
              />
              <Seletor
                descricao="Ordem"
                valor={filtros.ordem}
                opcoes={ORDENS}
                aoEscolher={(ordem) => mudarFiltros({ ordem })}
              />
            </>
          ) : null}
          {!temMissoes ? (
            <>
              <Seletor
                descricao="Retorno"
                valor={filtros.retorno}
                opcoes={RETORNOS}
                aoEscolher={(retorno) => mudarFiltros({ retorno })}
              />
              <Seletor
                descricao="Liga dos Desbravadores"
                valor={filtros.liga}
                opcoes={FILTROS_DA_LIGA}
                aoEscolher={(valor) => mudarFiltros({ liga: valor })}
              />
              <Botao
                titulo="Só disponíveis"
                ligado={filtros.soDisponiveis}
                aoPressionar={() => mudarFiltros({ soDisponiveis: !filtros.soDisponiveis })}
              />
            </>
          ) : null}
          {personagem.nivel ? (
            <Seletor
              descricao="Filtrar pelo personagem"
              valor={personagem.filtro}
              opcoes={FILTROS_DO_PERSONAGEM}
              aoEscolher={(filtro) => executar({ tipo: 'mudarPersonagem', mudanca: { filtro } })}
            />
          ) : null}
          {temMissoes ? (
            <Botao
              titulo="Só pendentes"
              ligado={filtros.soPendentes}
              aoPressionar={() => mudarFiltros({ soPendentes: !filtros.soPendentes })}
            />
          ) : null}
          {aba === 'evento' ? (
            <Botao
              titulo="Sino Premium"
              descricao="Mostrar as recompensas do Sino de Apoio Premium"
              ligado={estado.sinoPremium}
              aoPressionar={() => executar({ tipo: 'alternarSinoPremium' })}
            />
          ) : null}
          {noPainel ? (
            <Botao
              titulo="Limpar filtros"
              desativado={!temFiltro}
              aoPressionar={() => mudarFiltros(SEM_FILTROS)}
            />
          ) : (
            <>
              <AcoesDaLista
                estado={estado}
                buscando={!!filtros.busca}
                podeDesfazer={podeDesfazer}
                podeLimpar={podeLimpar}
                executar={executar}
              />
              {resetar}
            </>
          )}
        </Faixa>
      </Secao>
      {aba !== 'instancias' ? (
        <BonusDeExp aba={aba} bonus={estado.bonus[aba]} executar={executar} />
      ) : null}
      {liga ? (
        <Secao titulo="Liga dos Desbravadores">
          <View style={[estilos.faixa, estilos.quebra, noPainel && estilos.semMargem]}>
            <Texto style={estilos.liga}>
              {noPainel ? null : <Texto forte>Liga dos Desbravadores </Texto>}
              {`Hoje: ${liga.cacadasHoje} de ${TOTAL_DE_CACADAS} missões, ${contar(liga.moedasHoje, 'moeda', 'moedas')} e ${formatarNumero(liga.expHoje)} EXP · Total: ${contar(liga.moedasNoTotal, 'moeda', 'moedas')}`}
            </Texto>
            <Botao
              titulo="Somar ao registrar"
              descricao="Ao registrar uma instância, marcar também a missão da Liga"
              ligado={estado.somarLigaAoRegistrar}
              aoPressionar={() => executar({ tipo: 'alternarSomaDaLiga' })}
            />
          </View>
        </Secao>
      ) : null}
      {noPainel ? <View style={estilos.resetar}>{resetar}</View> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: {
    width: '100%',
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
  },
  faixa: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16 },
  quebra: { flexWrap: 'wrap' },
  /** O bloco do painel já tem as margens. */
  semMargem: { paddingHorizontal: 0 },
  resetar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
  },
  busca: {
    flexGrow: 1,
    minWidth: 220,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: RAIO,
    fontFamily: FONTES.texto,
    fontSize: 16,
  },
  liga: { flex: 1, minWidth: 220 },
});
