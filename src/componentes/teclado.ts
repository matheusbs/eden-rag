import { Platform, type GestureResponderEvent } from 'react-native';

interface Tecla {
  key: string;
  repeat: boolean;
  shiftKey: boolean;
  preventDefault: () => void;
}

/**
 * Na Web, o Pressable só aceita a barra de espaço em botões. Espalhe o resultado
 * nas caixas de marcar e nas abas para ela funcionar nelas também.
 */
export function aoTeclarEspaco(agir: (comShift: boolean) => void): object {
  if (Platform.OS !== 'web') return {};
  return {
    onKeyDown: (tecla: Tecla) => {
      if (tecla.key !== ' ') return;
      // Sem isto, a página rola.
      tecla.preventDefault();
      if (!tecla.repeat) agir(tecla.shiftKey);
    },
  };
}

/** No clique o Shift vem em `nativeEvent`; no Enter, no próprio evento; no celular não existe. */
export function segurouShift(evento: GestureResponderEvent): boolean {
  const { shiftKey } = (evento.nativeEvent ?? evento) as { shiftKey?: boolean };
  return shiftKey === true;
}
