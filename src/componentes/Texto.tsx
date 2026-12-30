import { Text, type TextProps } from 'react-native';

import { useCores } from './tema';

interface Props extends TextProps {
  tamanho?: number;
  forte?: boolean;
  suave?: boolean;
}

export function Texto({ tamanho = 14, forte = false, suave = false, style, ...resto }: Props) {
  const cores = useCores();
  return (
    <Text
      style={[
        {
          color: suave ? cores.suave : cores.texto,
          fontSize: tamanho,
          lineHeight: Math.round(tamanho * 1.35),
          fontWeight: forte ? '700' : '400',
        },
        style,
      ]}
      {...resto}
    />
  );
}
