import { StyleSheet, View } from 'react-native';

import { INSTANCIAS, MISSOES } from '../dados/catalogo';
import { percentuaisDeBonus, somarMissoes } from '../dominio/experiencia';
import { estaDisponivel, retornoDaInstancia } from '../dominio/listagem';
import { diaDoJogo } from '../dominio/tempo';
import { formatarNumero } from '../dominio/texto';
import type { Estado } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { t } from '../idioma/idioma';
import { descreverNivelFinal, PrevisaoDeNivel } from './PrevisaoDeNivel';
import { useCores, useTemPainel } from './tema';
import { Texto } from './Texto';

interface DadosDoResumo {
  numeros: { nome: string; valor: number }[];
  progresso: number;
  descricao: string;
  /** O mesmo em até três partes curtas, para o topo do celular. */
  emUmaLinha: string[];
}

const NOMES_DAS_MOEDAS: Partial<Record<keyof typeof MISSOES, string>> = {
  eden: 'Moedas do Éden',
  ilusao: 'Pedras Ilusionais',
  evento: 'Certificados',
};

const comPercentual = (nome: string, percentual: number) =>
  percentual ? t('{0} (+{1}%)', nome, percentual) : nome;

function resumirMissoes(aba: keyof typeof MISSOES, estado: Estado): DadosDoResumo {
  const bonus = estado.bonus[aba];
  const percentuais = percentuaisDeBonus(bonus);
  const totais = somarMissoes(MISSOES[aba], estado.marcacoes, bonus);
  // Uma missão já feita continua contando mesmo depois de sair da lista.
  const consideradas = MISSOES[aba].filter(
    ({ id }) => !estado.foraDaLista.includes(id) || estado.marcacoes[id],
  ).length;
  const numeros = [
    { nome: comPercentual(t('EXP base'), percentuais.base), valor: totais.base },
    { nome: comPercentual(t('EXP classe'), percentuais.classe), valor: totais.classe },
  ];
  const nomeDasMoedas = NOMES_DAS_MOEDAS[aba];
  if (nomeDasMoedas) numeros.push({ nome: t(nomeDasMoedas), valor: totais.moedas });
  return {
    numeros,
    progresso: totais.cumpridas / (consideradas || 1),
    descricao: t('{0} de {1} missões cumpridas', totais.cumpridas, consideradas),
    emUmaLinha: [
      t('{0} de {1}', totais.cumpridas, consideradas),
      `${formatarNumero(totais.base)} EXP`,
      descreverNivelFinal(estado, aba) ?? '',
    ],
  };
}

function resumirInstancias(estado: Estado, agora: number): DadosDoResumo {
  const hoje = diaDoJogo(agora);
  const registros = Object.values(estado.registros);
  const naLista = INSTANCIAS.filter(({ id }) => !estado.foraDaLista.includes(id));
  const emEspera = naLista.filter((i) => retornoDaInstancia(i, estado, agora) > 0).length;
  const vezes = registros.reduce((soma, registro) => soma + registro.vezes, 0);
  const vezesHoje = registros
    .flatMap(({ historico }) => historico)
    .filter(({ horario }) => diaDoJogo(horario) === hoje).length;
  const disponiveis = naLista.filter((i) => estaDisponivel(i, estado, agora)).length;
  return {
    numeros: [
      { nome: t('Vezes registradas'), valor: vezes },
      { nome: t('Hoje'), valor: vezesHoje },
      { nome: t('Disponíveis'), valor: disponiveis },
    ],
    progresso: emEspera / (naLista.length || 1),
    descricao: t('{0} de {1} em espera', emEspera, naLista.length),
    emUmaLinha: [
      t('{0} disponíveis', disponiveis),
      t('{0} hoje', vezesHoje),
      t('{0} em espera', emEspera),
    ],
  };
}

export function resumirAba(estado: Estado, agora: number): DadosDoResumo {
  return estado.aba === 'instancias'
    ? resumirInstancias(estado, agora)
    : resumirMissoes(estado.aba, estado);
}

export function BarraDeProgresso({
  progresso,
  descricao,
}: Pick<DadosDoResumo, 'progresso' | 'descricao'>) {
  const cores = useCores();
  return (
    <View
      role="progressbar"
      aria-label={descricao}
      aria-valuenow={Math.round(progresso * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      style={[estilos.barra, { backgroundColor: cores.linha }]}
    >
      <View
        style={[estilos.preenchido, { backgroundColor: cores.ouro, width: `${progresso * 100}%` }]}
      />
    </View>
  );
}

interface Props {
  estado: Estado;
  agora: number;
  naLista: number;
  executar: Executar;
}

/** Os totais da aba e o nível final. No celular, a barra já está no topo. */
export function Resumo({ estado, agora, naLista, executar }: Props) {
  const cores = useCores();
  const temPainel = useTemPainel();
  const { numeros, progresso, descricao } = resumirAba(estado, agora);
  return (
    <View style={estilos.conteudo}>
      <View style={estilos.numeros}>
        {numeros.map(({ nome, valor }, indice) => (
          <View key={indice}>
            <Texto tamanho={13} suave>
              {nome}
            </Texto>
            <Texto tamanho={20} style={indice === 2 && { color: cores.ouro }}>
              {formatarNumero(valor)}
            </Texto>
          </View>
        ))}
      </View>
      {temPainel ? <BarraDeProgresso progresso={progresso} descricao={descricao} /> : null}
      <Texto suave>{t('{0} · {1} na lista', descricao, naLista)}</Texto>
      {estado.aba === 'instancias' ? null : (
        <PrevisaoDeNivel aba={estado.aba} estado={estado} executar={executar} />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  conteudo: { gap: 6 },
  numeros: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  barra: { height: 4, overflow: 'hidden' },
  preenchido: { height: '100%' },
});
