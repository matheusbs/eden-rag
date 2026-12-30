import { useContext, type ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';

import { DentroDoPainel, useTelaLarga } from './tema';

/** Duas colunas no painel, linhas na tela larga; no celular, desliza para o lado. */
export function Faixa({ children }: { children: ReactNode }) {
  const telaLarga = useTelaLarga();
  if (useContext(DentroDoPainel)) return <View style={estilos.grade}>{children}</View>;
  if (telaLarga) return <View style={[estilos.faixa, estilos.quebra]}>{children}</View>;
  return (
    <ScrollView
      horizontal
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator={false}
      style={estilos.deslizante}
      contentContainerStyle={estilos.faixa}
    >
      {children}
    </ScrollView>
  );
}

/** Só a Web chega à largura do painel fora de tablets; neles, os campos quebram em linhas. */
const GRADE = Platform.select<ViewStyle>({
  web: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 } as unknown as ViewStyle,
  default: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});

const estilos = StyleSheet.create({
  faixa: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16 },
  quebra: { flexWrap: 'wrap' },
  deslizante: { flexGrow: 0 },
  grade: GRADE,
});
