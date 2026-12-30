import { Pressable, StyleSheet, View } from 'react-native';

import type { Aba } from '../dominio/tipos';
import { aoTeclarEspaco } from './teclado';
import { RAIO, useCores } from './tema';
import { Texto } from './Texto';

interface Props {
  abas: { id: Aba; nome: string; liberados?: number }[];
  ativa: Aba;
  aoEscolher: (aba: Aba) => void;
}

/** Menu em lista, com o nome inteiro e quantas o nível libera em cada uma. */
export function AbasDoPainel({ abas, ativa, aoEscolher }: Props) {
  const cores = useCores();
  return (
    <View role="tablist" aria-orientation="vertical" style={estilos.abas}>
      {abas.map(({ id, nome, liberados }) => {
        const aberta = id === ativa;
        return (
          <Pressable
            key={id}
            role="tab"
            aria-selected={aberta}
            aria-label={nome}
            onPress={() => aoEscolher(id)}
            {...aoTeclarEspaco(() => aoEscolher(id))}
            style={({ pressed }) => [
              estilos.aba,
              { opacity: pressed ? 0.7 : 1 },
              aberta && { backgroundColor: cores.acento },
            ]}
          >
            <Texto forte={aberta} style={aberta && { color: cores.sobreAcento }}>
              {nome}
            </Texto>
            {liberados === undefined ? null : (
              <Texto suave={!aberta} style={aberta && { color: cores.sobreAcento }}>
                {liberados}
              </Texto>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  abas: { marginHorizontal: -10 },
  aba: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 30,
    paddingHorizontal: 10,
    borderRadius: RAIO,
  },
});
