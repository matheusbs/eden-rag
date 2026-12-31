import { StyleSheet, TextInput } from 'react-native';

import { FONTES, RAIO, useAlturaDoControle, useCores, useTemPainel } from './tema';

interface Props {
  busca: string;
  aoBuscar: (busca: string) => void;
}

export function CampoDeBusca({ busca, aoBuscar }: Props) {
  const cores = useCores();
  const altura = useAlturaDoControle();
  const temPainel = useTemPainel();
  return (
    <TextInput
      role="searchbox"
      aria-label="Buscar"
      value={busca}
      onChangeText={aoBuscar}
      placeholder={temPainel ? 'Buscar missão, monstro ou item' : 'Buscar'}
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
}

const estilos = StyleSheet.create({
  busca: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: RAIO,
    fontFamily: FONTES.texto,
    fontSize: 16,
  },
});
