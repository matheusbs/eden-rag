import { Pressable, StyleSheet, View } from 'react-native';

import { CaixaDeMarcar, type SituacaoDaCaixa } from './CaixaDeMarcar';
import { useCores } from './tema';
import { Texto } from './Texto';

interface Props {
  nome: string;
  resumo: string;
  aberto: boolean;
  aoAlternar: () => void;
  aoTirarDaLista: () => void;
  /** Ausente nos grupos de instâncias, que não têm marcação. */
  marcacao?: { situacao: SituacaoDaCaixa; aoMarcar: () => void };
}

export function CabecalhoDeGrupo({ nome, resumo, aberto, aoAlternar, aoTirarDaLista, marcacao }: Props) {
  const cores = useCores();
  return (
    <View style={[estilos.grupo, { backgroundColor: cores.madeira, borderColor: cores.fundo }]}>
      {marcacao ? (
        <Pressable
          role="checkbox"
          aria-checked={marcacao.situacao}
          aria-label={`Marcar ${nome}`}
          hitSlop={10}
          onPress={marcacao.aoMarcar}
        >
          <CaixaDeMarcar marcada={marcacao.situacao} />
        </Pressable>
      ) : null}
      <Pressable
        role="button"
        aria-expanded={aberto}
        aria-label={`${nome}, ${resumo}`}
        onPress={aoAlternar}
        style={estilos.titulo}
      >
        <Texto tamanho={17} forte style={{ color: cores.textoNaMadeira }}>
          {`${aberto ? '▾' : '▸'} ${nome}`}
        </Texto>
        <Texto tamanho={13} style={{ color: cores.suaveNaMadeira }}>
          {resumo}
        </Texto>
      </Pressable>
      <Pressable
        role="button"
        aria-label={`Não quero fazer o grupo inteiro: ${nome}`}
        hitSlop={6}
        onPress={aoTirarDaLista}
        style={estilos.tirar}
      >
        <Texto forte style={{ color: cores.textoNaMadeira }}>
          ✕
        </Texto>
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  grupo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 8,
    minHeight: 48,
    borderBottomWidth: 2,
  },
  titulo: {
    flex: 1,
    minHeight: 46,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    alignContent: 'center',
    columnGap: 10,
  },
  // Mesma medida do ✕ das linhas, para ficarem alinhados.
  tirar: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
});
