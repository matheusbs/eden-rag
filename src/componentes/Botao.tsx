import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Texto } from './Texto';
import { useCores } from './tema';

interface Props {
  titulo: string;
  aoPressionar: () => void;
  /** Informe para botões que ligam e desligam. */
  ligado?: boolean;
  desativado?: boolean;
  sobreMadeira?: boolean;
  destaque?: boolean;
  descricao?: string;
  papel?: 'button' | 'tab';
  style?: StyleProp<ViewStyle>;
}

export function Botao({
  titulo,
  aoPressionar,
  ligado,
  desativado = false,
  sobreMadeira = false,
  destaque = false,
  descricao,
  papel = 'button',
  style,
}: Props) {
  const cores = useCores();
  const corLigado = sobreMadeira ? '#ffffff' : cores.madeira;
  const corDoTexto = sobreMadeira ? cores.textoNaMadeira : destaque ? cores.carimbo : cores.texto;
  const corDoTextoLigado = sobreMadeira ? '#5d3520' : cores.textoNaMadeira;
  const corDaBorda = sobreMadeira
    ? cores.bordaNaMadeira
    : destaque
      ? cores.carimbo
      : cores.linha;
  return (
    <Pressable
      role={papel}
      aria-label={descricao ?? titulo}
      aria-disabled={desativado}
      aria-selected={papel === 'tab' ? !!ligado : undefined}
      aria-pressed={papel === 'button' ? ligado : undefined}
      accessibilityState={papel === 'button' && ligado !== undefined ? { selected: ligado } : undefined}
      disabled={desativado}
      onPress={aoPressionar}
      style={({ pressed }) => [
        estilos.botao,
        {
          borderColor: ligado ? corLigado : corDaBorda,
          backgroundColor: ligado ? corLigado : 'transparent',
          opacity: desativado ? 0.45 : pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      <Texto forte style={{ color: ligado ? corDoTextoLigado : corDoTexto }}>
        {titulo}
      </Texto>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  botao: {
    minHeight: 40,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
