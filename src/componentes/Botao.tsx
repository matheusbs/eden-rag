import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { aoTeclarEspaco } from './teclado';
import { Texto } from './Texto';
import { RAIO, useAlturaDoControle, useCores } from './tema';

interface Props {
  titulo: string;
  aoPressionar: () => void;
  /** Informe para botões que ligam e desligam. */
  ligado?: boolean;
  desativado?: boolean;
  destaque?: boolean;
  /** Para o que apaga. */
  perigo?: boolean;
  descricao?: string;
  papel?: 'button' | 'tab';
  style?: StyleProp<ViewStyle>;
}

export function Botao({
  titulo,
  aoPressionar,
  ligado,
  desativado = false,
  destaque = false,
  perigo = false,
  descricao,
  papel = 'button',
  style,
}: Props) {
  const cores = useCores();
  const altura = useAlturaDoControle();
  const corBase = perigo ? cores.perigo : destaque ? cores.acento : cores.texto;
  // A aba aberta é preenchida; filtros e opções ligados só ganham um tom.
  const ehAba = papel === 'tab';
  const fundoLigado = ehAba ? cores.acento : cores.acentoLeve;
  const textoLigado = ehAba ? cores.sobreAcento : cores.acento;
  return (
    <Pressable
      role={papel}
      aria-label={descricao ?? titulo}
      aria-disabled={desativado}
      aria-selected={papel === 'tab' ? !!ligado : undefined}
      aria-pressed={papel === 'button' ? ligado : undefined}
      accessibilityState={
        papel === 'button' && ligado !== undefined ? { selected: ligado } : undefined
      }
      disabled={desativado}
      onPress={aoPressionar}
      {...(ehAba ? aoTeclarEspaco(aoPressionar) : {})}
      style={({ pressed }) => [
        estilos.botao,
        {
          minHeight: altura,
          borderColor: ligado ? cores.acento : destaque || perigo ? corBase : cores.borda,
          backgroundColor: ligado ? fundoLigado : cores.campo,
          opacity: desativado ? 0.45 : pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      <Texto forte style={{ color: ligado ? textoLigado : corBase }}>
        {titulo}
      </Texto>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  botao: {
    maxWidth: '100%',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: RAIO,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
