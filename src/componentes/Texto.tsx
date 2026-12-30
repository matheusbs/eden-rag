import { Text, type TextProps } from 'react-native';

import { FONTES, useCores } from './tema';

interface Props extends TextProps {
  tamanho?: number;
  forte?: boolean;
  suave?: boolean;
  titulo?: boolean;
}

export function Texto({
  tamanho = 14,
  forte = false,
  suave = false,
  titulo = false,
  style,
  ...resto
}: Props) {
  const cores = useCores();
  return (
    <Text
      style={[
        {
          color: suave ? cores.suave : cores.texto,
          fontSize: tamanho,
          lineHeight: Math.round(tamanho * 1.35),
          fontFamily: titulo ? FONTES.titulo : forte ? FONTES.forte : FONTES.texto,
          // Números da mesma largura, para as colunas de EXP ficarem alinhadas.
          fontVariant: titulo ? undefined : ['tabular-nums'],
        },
        style,
      ]}
      {...resto}
    />
  );
}
