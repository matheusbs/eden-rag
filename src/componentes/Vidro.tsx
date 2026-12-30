import type { ReactNode } from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type Role,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useCores } from './tema';

interface Props {
  children?: ReactNode;
  /** Quase opaco, para o que fica por cima de texto rolando. */
  forte?: boolean;
  /** Parte da página, para quem navega por leitor de tela. */
  role?: Role;
  style?: StyleProp<ViewStyle>;
}

/** Só a Web tem este desfoque; no celular, a transparência sozinha dá o efeito. */
const DESFOQUE = Platform.select({
  web: { backdropFilter: 'blur(22px) saturate(150%)' } as ViewStyle,
});

/** Superfície translúcida. Uma por área da tela: desfocar linha por linha pesaria a rolagem. */
export function Vidro({ children, forte = false, role, style }: Props) {
  const cores = useCores();
  return (
    <View
      role={role}
      style={[
        estilos.vidro,
        { backgroundColor: forte ? cores.vidroForte : cores.vidro, borderColor: cores.brilho },
        DESFOQUE,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({ vidro: { borderWidth: 0 } });
