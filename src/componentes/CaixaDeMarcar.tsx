import { StyleSheet, View } from 'react-native';

import { Texto } from './Texto';
import { useCores } from './tema';

export type SituacaoDaCaixa = boolean | 'mixed';

/** Só o desenho da caixa; quem recebe o toque é a linha em volta. */
export function CaixaDeMarcar({ marcada }: { marcada: SituacaoDaCaixa }) {
  const cores = useCores();
  return (
    <View
      style={[
        estilos.caixa,
        {
          borderColor: marcada ? cores.carimbo : cores.suave,
          backgroundColor: marcada ? cores.carimbo : cores.fundo,
        },
      ]}
    >
      {marcada ? (
        <Texto tamanho={13} forte style={{ color: cores.fundo }}>
          {marcada === 'mixed' ? '–' : '✓'}
        </Texto>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
