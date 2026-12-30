import { StyleSheet, View } from 'react-native';

import { Texto } from './Texto';
import { RAIO, useCores } from './tema';

export type SituacaoDaCaixa = boolean | 'mixed';

/** Só o desenho da caixa; quem recebe o toque é a linha em volta. */
export function CaixaDeMarcar({ marcada }: { marcada: SituacaoDaCaixa }) {
  const cores = useCores();
  return (
    <View
      style={[
        estilos.caixa,
        {
          borderColor: marcada ? cores.acento : cores.suave,
          backgroundColor: marcada ? cores.acento : cores.campo,
        },
      ]}
    >
      {marcada ? (
        <Texto tamanho={13} forte style={{ color: cores.sobreAcento }}>
          {marcada === 'mixed' ? '–' : '✓'}
        </Texto>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: {
    width: 22,
    height: 22,
    borderWidth: 1.5,
    borderRadius: RAIO,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
