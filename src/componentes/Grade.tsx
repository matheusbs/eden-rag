import { Children, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

/** Controles em duas colunas iguais. Cada filho direto ocupa uma casa. */
export function Grade({ children }: { children: ReactNode }) {
  return (
    <View style={estilos.grade}>
      {Children.map(children, (filho) =>
        filho ? <View style={estilos.casa}>{filho}</View> : null,
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  casa: { flexBasis: '45%', flexGrow: 1, maxWidth: '50%' },
});
