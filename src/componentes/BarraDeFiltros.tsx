import { useContext, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { GRUPOS, MISSOES } from '../dados/catalogo';
import { BONUS_MAXIMO_DO_SERVIDOR } from '../dominio/estado';
import { NOMES_DAS_PLACAS, resumirLiga, TOTAL_DE_CACADAS } from '../dominio/liga';
import type { FiltroDaLiga, FiltroDeRetorno, Filtros, Ordem } from '../dominio/listagem';
import { contar, formatarNumero } from '../dominio/texto';
import type { Aba, AbaDeMissao, Bonus, Estado, FiltroDePersonagem } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { Botao } from './Botao';
import { BotaoComConfirmacao } from './BotaoComConfirmacao';
import { CampoDeNumero } from './CampoDeNumero';
import { Seletor, type Opcao } from './Seletor';
import { DentroDoPainel, FONTES, RAIO, useCores, useTelaLarga } from './tema';
import { Texto } from './Texto';

const FAIXAS: Partial<Record<Aba, { valor: string; nome: string }[]>> = {
  eden: [
    { valor: '', nome: 'Todas' },
    { valor: '100', nome: 'Nv. 100 a 110' },
    { valor: '120', nome: 'Nv. 120 a 140' },
    { valor: '130', nome: 'Nv. 130 a 190' },
  ],
  ilusao: [
    { valor: '', nome: 'Todas' },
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
const MANUAIS = [
  { valor: '0', nome: 'Não' },
  { valor: '50', nome: '+50%' },
  { valor: '100', nome: '+100%' },
  { valor: '200', nome: '+200%' },
];
const OUTRO = 'outro';
const BONUS_DO_SERVIDOR = ['0', '10', '50', '100', '200', '300'];
const OPCOES_DO_SERVIDOR = [
  ...BONUS_DO_SERVIDOR.map((valor) => ({ valor, nome: valor === '0' ? 'Normal' : `+${valor}%` })),
  { valor: OUTRO, nome: 'Outro' },
];

const LOCAIS = Object.fromEntries(
  Object.entries(MISSOES).map(([aba, missoes]) => {
    const locais = [...new Set(missoes.flatMap(({ local }) => (local ? [local] : [])))];
    return [
      aba,
      [{ valor: '', nome: 'Todos os locais' }, ...locais.map((local) => ({ valor: local, nome: local }))],
    ];
  }),
) as Record<AbaDeMissao, Opcao<string>[]>;

/** Quebra em linhas na tela larga e no painel; no celular, desliza para o lado. */
function Faixa({ children }: { children: ReactNode }) {
  const telaLarga = useTelaLarga();
  const noPainel = useContext(DentroDoPainel);
  if (telaLarga || noPainel) return <View style={[estilos.faixa, estilos.quebra]}>{children}</View>;
  return (
    <ScrollView
      horizontal
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator={false}
      style={estilos.deslizante}
      contentContainerStyle={estilos.faixa}
    >
      {children}
    </ScrollView>
  );
}

function FaixaDeBonus({
  aba,
  bonus,
  executar,
}: {
  aba: AbaDeMissao;
  bonus: Bonus;
  executar: Executar;
}) {
  const [escolheuOutro, definirEscolheuOutro] = useState(false);
  const mudar = (mudanca: Partial<Bonus>) => executar({ tipo: 'mudarBonus', aba, mudanca });
  const servidor = String(bonus.servidor);
  const usaOutro = escolheuOutro || !BONUS_DO_SERVIDOR.includes(servidor);
  return (
    <Faixa>
      <View style={estilos.campo}>
        <Texto forte>Manual base</Texto>
        <Seletor
          descricao="Manual de EXP de base"
          valor={String(bonus.manualBase)}
          opcoes={MANUAIS}
          aoEscolher={(valor) => mudar({ manualBase: Number(valor) })}
        />
      </View>
      <View style={estilos.campo}>
        <Texto forte>Manual classe</Texto>
        <Seletor
          descricao="Manual de EXP de classe"
          valor={String(bonus.manualClasse)}
          opcoes={MANUAIS}
          aoEscolher={(valor) => mudar({ manualClasse: Number(valor) })}
        />
      </View>
      <View style={estilos.campo}>
        <Texto forte>Freya</Texto>
        <Seletor
          descricao="Bônus do servidor Freya"
          valor={usaOutro ? OUTRO : servidor}
          opcoes={OPCOES_DO_SERVIDOR}
          aoEscolher={(valor) => {
            definirEscolheuOutro(valor === OUTRO);
            if (valor !== OUTRO) mudar({ servidor: Number(valor) });
          }}
        />
        {usaOutro ? (
          <CampoDeNumero
            descricao="Bônus do servidor em porcentagem"
            valor={bonus.servidor}
            aoConfirmar={(valor) => mudar({ servidor: valor })}
            dica="%"
            digitos={String(BONUS_MAXIMO_DO_SERVIDOR).length}
          />
        ) : null}
      </View>
      <Botao
        titulo="Biscoiteira +5%"
        descricao="Kafra dos Biscoitos: +5% de EXP de classe"
        ligado={bonus.biscoiteira}
        aoPressionar={() => mudar({ biscoiteira: !bonus.biscoiteira })}
      />
    </Faixa>
  );
}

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
  const noPainel = useContext(DentroDoPainel);
  const { aba, personagem } = estado;
  const temMissoes = aba !== 'instancias';
  const temAberto = GRUPOS[aba].some(({ id }) => !estado.gruposRecolhidos.includes(id));
  const liga = temMissoes ? undefined : resumirLiga(estado.liga, agora);

  return (
    <View style={[estilos.barra, { borderColor: cores.linha }, noPainel && estilos.semBorda]}>
      <Faixa>
        <TextInput
          role="searchbox"
          aria-label="Buscar"
          value={filtros.busca}
          onChangeText={(busca) => mudarFiltros({ busca })}
          placeholder="Buscar missão, monstro ou item"
          placeholderTextColor={cores.suave}
          maxLength={60}
          autoCorrect={false}
          style={[estilos.busca, {
              color: cores.texto,
              borderColor: cores.borda,
              backgroundColor: cores.campo,
            }]}
        />
        {FAIXAS[aba]?.map(({ valor, nome }) => (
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
        <Botao
          titulo={temAberto ? 'Recolher tudo' : 'Expandir tudo'}
          desativado={!!filtros.busca}
          aoPressionar={() => executar({ tipo: 'recolherTudo', recolher: temAberto })}
        />
        <Botao
          titulo="Desfazer"
          desativado={!podeDesfazer}
          aoPressionar={() => executar({ tipo: 'desfazer' })}
        />
        <Botao
          titulo="Limpar aba"
          desativado={!podeLimpar}
          aoPressionar={() => executar({ tipo: 'limparAba' })}
        />
        <BotaoComConfirmacao
          key={aba}
          titulo="Resetar tudo"
          confirmacao={`Apagar tudo de ${nomeDoPersonagem}`}
          aoConfirmar={aoResetar}
        />
      </Faixa>
      {temMissoes ? (
        <FaixaDeBonus key={aba} aba={aba} bonus={estado.bonus[aba]} executar={executar} />
      ) : null}
      {liga ? (
        <View style={[estilos.faixa, estilos.quebra]}>
          <Texto style={estilos.liga}>
            <Texto forte>Liga dos Desbravadores </Texto>
            {`Hoje: ${liga.cacadasHoje} de ${TOTAL_DE_CACADAS} missões, ${contar(liga.moedasHoje, 'moeda', 'moedas')} e ${formatarNumero(liga.expHoje)} EXP · Total: ${contar(liga.moedasNoTotal, 'moeda', 'moedas')}`}
          </Texto>
          <Botao
            titulo="Somar ao registrar"
            descricao="Ao registrar uma instância, marcar também a missão da Liga"
            ligado={estado.somarLigaAoRegistrar}
            aoPressionar={() => executar({ tipo: 'alternarSomaDaLiga' })}
          />
        </View>
      ) : null}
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
  /** O nome e a caixa dele mudam de linha juntos. */
  campo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  quebra: { flexWrap: 'wrap' },
  deslizante: { flexGrow: 0 },
  semBorda: { borderBottomWidth: 0 },
  busca: {
    flexGrow: 1,
    minWidth: 220,
    minHeight: 40,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: RAIO,
    fontFamily: FONTES.texto,
    fontSize: 16,
  },
  liga: { flex: 1, minWidth: 220 },
});
