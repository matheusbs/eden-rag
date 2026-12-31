import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Aba } from '../dominio/tipos';
import { aoTeclarEspaco } from './teclado';
import { useCores } from './tema';
import { Texto } from './Texto';
import { Vidro } from './Vidro';

interface Props {
  abas: { id: Aba; nome: string; nomeCurto: string; liberados?: number }[];
  ativa: Aba;
  aoEscolher: (aba: Aba) => void;
}

/** As cinco listas sempre à vista no pé da tela, sem nada escondido na lateral. */
export function AbasDeBaixo({ abas, ativa, aoEscolher }: Props) {
  const cores = useCores();
  const margens = useSafeAreaInsets();
  return (
    <Vidro
      forte
      role="navigation"
      style={[estilos.barra, { borderColor: cores.linha, paddingBottom: margens.bottom }]}
    >
      <View role="tablist" style={estilos.abas}>
        {abas.map(({ id, nome, nomeCurto, liberados }) => {
          const aberta = id === ativa;
          const cor = { color: aberta ? cores.acento : cores.suave };
          return (
            <Pressable
              key={id}
              role="tab"
              aria-selected={aberta}
              aria-label={nome}
              onPress={() => aoEscolher(id)}
              {...aoTeclarEspaco(() => aoEscolher(id))}
              style={[estilos.aba, { borderColor: aberta ? cores.acento : 'transparent' }]}
            >
              <Texto tamanho={12} forte={aberta} numberOfLines={1} style={cor}>
                {nomeCurto}
              </Texto>
              {liberados === undefined ? null : (
                <Texto tamanho={12} forte={aberta} style={cor}>
                  {liberados}
                </Texto>
              )}
            </Pressable>
          );
        })}
      </View>
    </Vidro>
  );
}

const estilos = StyleSheet.create({
  barra: { borderTopWidth: 1 },
  abas: { flexDirection: 'row', width: '100%', maxWidth: 640, alignSelf: 'center' },
  aba: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 2,
  },
});
