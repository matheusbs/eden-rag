import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CORTINA, RAIO } from './tema';
import { Texto } from './Texto';

const DURACAO = 3500;

interface Props {
  mensagem: string;
  /** Muda a cada ação, para a mesma mensagem aparecer de novo. */
  acao: unknown;
}

/** Diz o que acabou de acontecer e some sozinho. */
export function Aviso({ mensagem, acao }: Props) {
  const [visto, definirVisto] = useState<Props>({ mensagem: '', acao: undefined });
  useEffect(() => {
    if (!mensagem) return;
    const espera = setTimeout(() => definirVisto({ mensagem, acao }), DURACAO);
    return () => clearTimeout(espera);
  }, [mensagem, acao]);

  const visivel = mensagem && (visto.mensagem !== mensagem || visto.acao !== acao);
  return (
    <View aria-live="polite" style={estilos.lugar}>
      {visivel ? (
        <View style={estilos.aviso}>
          <Texto style={estilos.texto}>{mensagem}</Texto>
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  lugar: {
    position: 'absolute',
    bottom: 12,
    left: 16,
    right: 16,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  aviso: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RAIO,
    backgroundColor: CORTINA.slice(0, 7) + 'f2',
  },
  texto: { color: '#ffffff' },
});
