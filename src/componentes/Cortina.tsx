import { Pressable, StyleSheet } from 'react-native';

import { CORTINA } from './tema';

interface Props {
  descricao: string;
  aoFechar: () => void;
}

/**
 * Escurece a tela atrás do que abriu e fecha ao toque. Fica ao lado do conteúdo, e não em volta:
 * em volta, o VoiceOver leria tudo como um botão só.
 */
export function Cortina({ descricao, aoFechar }: Props) {
  return (
    <Pressable
      role="button"
      aria-label={descricao}
      tabIndex={-1}
      style={[StyleSheet.absoluteFill, { backgroundColor: CORTINA }]}
      onPress={aoFechar}
    />
  );
}
