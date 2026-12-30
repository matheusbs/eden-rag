import { Pressable } from 'react-native';

import { aoTeclarEspaco } from './teclado';
import { Texto } from './Texto';

interface Props {
  acesso: string;
  liberado: boolean;
  aoPressionar: () => void;
}

export function BotaoDeAcesso({ acesso, liberado, aoPressionar }: Props) {
  return (
    <Pressable
      role="checkbox"
      aria-checked={liberado}
      hitSlop={6}
      onPress={aoPressionar}
      {...aoTeclarEspaco(aoPressionar)}
    >
      <Texto
        tamanho={13}
        suave={!liberado}
        style={!liberado && { textDecorationLine: 'underline' }}
      >
        {liberado ? `✓ ${acesso}` : `Requer ${acesso}`}
      </Texto>
    </Pressable>
  );
}
