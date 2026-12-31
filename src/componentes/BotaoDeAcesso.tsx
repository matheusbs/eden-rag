import { Pressable } from 'react-native';

import { aoTeclarEspaco } from './teclado';
import { Texto } from './Texto';
import { t, traduzirNome } from '../idioma/idioma';

interface Props {
  acesso: string;
  liberado: boolean;
  aoPressionar: () => void;
}

export function BotaoDeAcesso({ acesso, liberado, aoPressionar }: Props) {
  const nome = traduzirNome(acesso);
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
        {liberado ? `✓ ${nome}` : t('Requer {0}', nome)}
      </Texto>
    </Pressable>
  );
}
