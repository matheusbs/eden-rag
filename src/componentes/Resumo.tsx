import { useContext } from 'react';
import { StyleSheet, View } from 'react-native';

import { INSTANCIAS, MISSOES } from '../dados/catalogo';
import { percentuaisDeBonus, somarMissoes } from '../dominio/experiencia';
import { estaDisponivel, retornoDaInstancia } from '../dominio/listagem';
import { diaDoJogo } from '../dominio/tempo';
import { formatarNumero } from '../dominio/texto';
import type { Estado } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { PrevisaoDeNivel } from './PrevisaoDeNivel';
import { Secao } from './Secao';
import { DentroDoPainel, useCores, useTelaLarga } from './tema';
import { Texto } from './Texto';

interface DadosDoResumo {
  numeros: { nome: string; valor: number }[];
  progresso: number;
  descricao: string;
}

const NOMES_DAS_MOEDAS: Partial<Record<keyof typeof MISSOES, string>> = {
  eden: 'Moedas do Éden',
  ilusao: 'Pedras Ilusionais',
  evento: 'Certificados',
};

const comPercentual = (nome: string, percentual: number) =>
  percentual ? `${nome} (+${percentual}%)` : nome;

function resumirMissoes(aba: keyof typeof MISSOES, estado: Estado): DadosDoResumo {
  const bonus = estado.bonus[aba];
  const percentuais = percentuaisDeBonus(bonus);
  const totais = somarMissoes(MISSOES[aba], estado.marcacoes, bonus);
  // Uma missão já feita continua contando mesmo depois de sair da lista.
  const consideradas = MISSOES[aba].filter(
    ({ id }) => !estado.foraDaLista.includes(id) || estado.marcacoes[id],
  ).length;
  const numeros = [
    { nome: comPercentual('EXP base', percentuais.base), valor: totais.base },
    { nome: comPercentual('EXP classe', percentuais.classe), valor: totais.classe },
  ];
  const nomeDasMoedas = NOMES_DAS_MOEDAS[aba];
  if (nomeDasMoedas) numeros.push({ nome: nomeDasMoedas, valor: totais.moedas });
  return {
    numeros,
    progresso: totais.cumpridas / (consideradas || 1),
    descricao: `${totais.cumpridas} de ${consideradas} missões cumpridas`,
  };
}

function resumirInstancias(estado: Estado, agora: number): DadosDoResumo {
  const hoje = diaDoJogo(agora);
  const registros = Object.values(estado.registros);
  const naLista = INSTANCIAS.filter(({ id }) => !estado.foraDaLista.includes(id));
  const emEspera = naLista.filter((i) => retornoDaInstancia(i, estado, agora) > 0).length;
  return {
    numeros: [
      { nome: 'Vezes registradas', valor: registros.reduce((soma, { vezes }) => soma + vezes, 0) },
      {
        nome: 'Hoje',
        valor: registros
          .flatMap(({ historico }) => historico)
          .filter(({ horario }) => diaDoJogo(horario) === hoje).length,
      },
      {
        nome: 'Disponíveis',
        valor: naLista.filter((instancia) => estaDisponivel(instancia, estado, agora)).length,
      },
    ],
    progresso: emEspera / (naLista.length || 1),
    descricao: `${emEspera} de ${naLista.length} em espera`,
  };
}

interface Props {
  estado: Estado;
  agora: number;
  naLista: number;
  mensagem: string;
  executar: Executar;
}

export function Resumo({ estado, agora, naLista, mensagem, executar }: Props) {
  const cores = useCores();
  const telaLarga = useTelaLarga();
  const noPainel = useContext(DentroDoPainel);
  const { numeros, progresso, descricao } =
    estado.aba === 'instancias'
      ? resumirInstancias(estado, agora)
      : resumirMissoes(estado.aba, estado);
  const suave = { color: cores.suave };
  return (
    <Secao titulo="Progresso" nota={mensagem}>
      <View style={[estilos.conteudo, noPainel && estilos.semMargem]}>
        <View style={estilos.numeros}>
          {numeros.map(({ nome, valor }, indice) => (
            <View key={indice}>
              <Texto tamanho={13} style={suave}>
                {nome}
              </Texto>
              <Texto
                tamanho={telaLarga ? 28 : 20}
                style={{ color: indice === 2 ? cores.ouro : cores.texto }}
              >
                {formatarNumero(valor)}
              </Texto>
            </View>
          ))}
        </View>
        <View
          role="progressbar"
          aria-label={descricao}
          aria-valuenow={Math.round(progresso * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          style={[estilos.barra, { backgroundColor: cores.linha }]}
        >
          <View
            style={[
              estilos.preenchido,
              { backgroundColor: cores.ouro, width: `${progresso * 100}%` },
            ]}
          />
        </View>
        <View style={estilos.situacao}>
          <Texto style={suave}>{`${descricao} · ${naLista} na lista`}</Texto>
          {noPainel ? null : (
            <Texto aria-live="polite" style={suave}>
              {mensagem}
            </Texto>
          )}
        </View>
        {estado.aba === 'instancias' ? null : (
          <PrevisaoDeNivel aba={estado.aba} estado={estado} executar={executar} />
        )}
      </View>
    </Secao>
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 6,
  },
  /** O bloco do painel já tem as margens. */
  semMargem: { paddingHorizontal: 0, paddingVertical: 0 },
  numeros: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  barra: { height: 4, overflow: 'hidden' },
  preenchido: { height: '100%' },
  situacao: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: 16,
  },
});
