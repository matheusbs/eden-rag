import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Texto } from './Texto';
import { useCores } from './tema';

export interface Opcao<T extends string> {
  valor: T;
  nome: string;
}

export interface PropsDoSeletor<T extends string> {
  descricao: string;
  valor: T;
  opcoes: Opcao<T>[];
  aoEscolher: (valor: T) => void;
  sobreMadeira?: boolean;
}

/** Lista de opções no celular. Na Web, `Seletor.web.tsx` usa o <select> do navegador. */
export function Seletor<T extends string>({
  descricao,
  valor,
  opcoes,
  aoEscolher,
  sobreMadeira = false,
}: PropsDoSeletor<T>) {
  const cores = useCores();
  const [aberto, definirAberto] = useState(false);
  const escolhida = opcoes.find((opcao) => opcao.valor === valor);
  return (
    <>
      <Pressable
        role="button"
        aria-label={`${descricao}: ${escolhida?.nome ?? ''}`}
        aria-expanded={aberto}
        onPress={() => definirAberto(true)}
        style={[
          estilos.campo,
          { borderColor: sobreMadeira ? cores.bordaNaMadeira : cores.linha },
        ]}
      >
        <Texto
          forte
          numberOfLines={1}
          style={sobreMadeira && { color: cores.textoNaMadeira }}
        >{`${escolhida?.nome ?? descricao} ▾`}</Texto>
      </Pressable>
      <Modal
        visible={aberto}
        transparent
        animationType="fade"
        onRequestClose={() => definirAberto(false)}
      >
        <Pressable
          aria-label="Fechar"
          style={estilos.cortina}
          onPress={() => definirAberto(false)}
        >
          <View style={[estilos.lista, { backgroundColor: cores.fundo }]}>
            <ScrollView>
              {opcoes.map((opcao) => (
                <Pressable
                  key={opcao.valor}
                  role="menuitem"
                  aria-selected={opcao.valor === valor}
                  onPress={() => {
                    aoEscolher(opcao.valor);
                    definirAberto(false);
                  }}
                  style={[estilos.opcao, { borderColor: cores.linha }]}
                >
                  <Texto tamanho={16} forte={opcao.valor === valor}>
                    {opcao.nome}
                  </Texto>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const estilos = StyleSheet.create({
  campo: {
    minHeight: 40,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderRadius: 8,
    justifyContent: 'center',
    flexShrink: 1,
  },
  cortina: { flex: 1, backgroundColor: '#1b1310b3', justifyContent: 'center', padding: 24 },
  lista: { maxHeight: '80%', borderRadius: 12, overflow: 'hidden' },
  opcao: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 18, borderBottomWidth: 1 },
});
