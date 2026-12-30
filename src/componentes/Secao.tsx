import { useContext, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { DentroDoPainel, useCores } from './tema';
import { Texto } from './Texto';

interface Props {
  titulo: string;
  /** Fica à direita do título. */
  nota?: string;
  /** Informe para o bloco abrir e fechar pelo título. */
  aberta?: boolean;
  aoAlternar?: () => void;
  children: ReactNode;
}

/** Bloco com título no painel lateral. Fora dele não há espaço para isso, e mostra só o conteúdo. */
export function Secao({ titulo, nota, aberta = true, aoAlternar, children }: Props) {
  const cores = useCores();
  if (!useContext(DentroDoPainel)) return children;
  const cabecalho = (
    <>
      <Texto
        role={aoAlternar ? undefined : 'heading'}
        aria-level={aoAlternar ? undefined : 2}
        forte
      >
        {aoAlternar ? `${aberta ? '▾' : '▸'} ${titulo}` : titulo}
      </Texto>
      {nota ? (
        <Texto aria-live="polite" tamanho={13} suave style={estilos.nota}>
          {nota}
        </Texto>
      ) : null}
    </>
  );
  return (
    <View style={[estilos.secao, { borderColor: cores.linha }]}>
      {aoAlternar ? (
        <Pressable
          role="button"
          aria-expanded={aberta}
          aria-label={nota ? `${titulo}: ${nota}` : titulo}
          hitSlop={8}
          onPress={aoAlternar}
          style={estilos.cabecalho}
        >
          {cabecalho}
        </Pressable>
      ) : (
        <View style={estilos.cabecalho}>{cabecalho}</View>
      )}
      {aberta ? children : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  secao: { gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1 },
  nota: { flexShrink: 1, textAlign: 'right' },
  cabecalho: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 12,
  },
});
