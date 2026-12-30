import { Pressable, StyleSheet } from 'react-native';

import { useCores } from './tema';
import { Texto } from './Texto';

interface Props {
  /** O item já está em “Não quero fazer”: o botão traz de volta em vez de tirar. */
  foraDaLista: boolean;
  descricao: string;
  forte?: boolean;
  aoPressionar: () => void;
}

/** O ✕ que tira da lista e o + que traz de volta, sempre no mesmo lugar da linha. */
export function BotaoTirarOuVoltar({ foraDaLista, descricao, forte = false, aoPressionar }: Props) {
  const cores = useCores();
  return (
    <Pressable
      role="button"
      aria-label={descricao}
      hitSlop={6}
      onPress={aoPressionar}
      style={estilos.botao}
    >
      <Texto
        tamanho={foraDaLista ? 20 : undefined}
        forte={forte || foraDaLista}
        style={{ color: foraDaLista ? cores.acento : forte ? cores.texto : cores.suave }}
      >
        {foraDaLista ? '+' : '✕'}
      </Texto>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  botao: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
});
