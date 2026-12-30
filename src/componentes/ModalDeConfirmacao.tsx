import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { Botao } from './Botao';
import { useCores } from './tema';
import { Texto } from './Texto';

interface Props {
  aberto: boolean;
  titulo: string;
  mensagem: string;
  confirmacao: string;
  aoConfirmar: () => void;
  aoCancelar: () => void;
}

/** Fecha sem fazer nada ao tocar fora, no Esc ou no voltar do Android. */
export function ModalDeConfirmacao({
  aberto,
  titulo,
  mensagem,
  confirmacao,
  aoConfirmar,
  aoCancelar,
}: Props) {
  const cores = useCores();
  return (
    <Modal
      visible={aberto}
      transparent
      animationType="fade"
      onRequestClose={aoCancelar}
      aria-label={titulo}
    >
      <View style={estilos.tela}>
        <Pressable
          aria-label="Fechar sem confirmar"
          tabIndex={-1}
          style={[StyleSheet.absoluteFill, estilos.cortina]}
          onPress={aoCancelar}
        />
        <View style={[estilos.caixa, { backgroundColor: cores.fundo, borderColor: cores.linha }]}>
          <Texto role="heading" tamanho={18} forte>
            {titulo}
          </Texto>
          <Texto>{mensagem}</Texto>
          <View style={estilos.botoes}>
            <Botao titulo="Cancelar" aoPressionar={aoCancelar} />
            <Botao titulo={confirmacao} destaque aoPressionar={aoConfirmar} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  cortina: { backgroundColor: '#1b1310b3' },
  caixa: { width: '100%', maxWidth: 420, gap: 12, padding: 20, borderWidth: 1, borderRadius: 12 },
  botoes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, paddingTop: 4 },
});
