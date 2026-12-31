import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Botao } from './Botao';
import { CORTINA, RAIO, useCores } from './tema';
import { Texto } from './Texto';
import { Vidro } from './Vidro';
import { t } from '../idioma/idioma';

interface Props {
  aberta: boolean;
  titulo: string;
  aoFechar: () => void;
  children: ReactNode;
}

/** Sobe do pé da tela, ao alcance do polegar. Fecha ao tocar fora, no Esc ou no voltar. */
export function Folha({ aberta, titulo, aoFechar, children }: Props) {
  const cores = useCores();
  const margens = useSafeAreaInsets();
  return (
    <Modal
      visible={aberta}
      transparent
      animationType="fade"
      onRequestClose={aoFechar}
      aria-label={titulo}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={estilos.tela}
      >
        <Pressable
          aria-label={t('Fechar {0}', titulo)}
          tabIndex={-1}
          style={[StyleSheet.absoluteFill, estilos.cortina]}
          onPress={aoFechar}
        />
        <Vidro forte style={[estilos.folha, { paddingBottom: 16 + margens.bottom }]}>
          <View style={[estilos.topo, { borderColor: cores.linha }]}>
            <Texto role="heading" aria-level={2} tamanho={18} forte style={estilos.titulo}>
              {titulo}
            </Texto>
            <Botao titulo={t('Pronto')} destaque aoPressionar={aoFechar} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={estilos.conteudo}>
            {children}
          </ScrollView>
        </Vidro>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  cortina: { backgroundColor: CORTINA },
  folha: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '85%',
    borderTopWidth: 1,
    borderTopLeftRadius: RAIO * 3,
    borderTopRightRadius: RAIO * 3,
  },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  titulo: { flex: 1 },
  conteudo: { gap: 12, paddingHorizontal: 16, paddingTop: 16 },
});
