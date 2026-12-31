import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Texto } from './Texto';
import { CORTINA, RAIO, useAlturaDoControle, useCores } from './tema';
import { t } from '../idioma/idioma';

export interface Opcao<T extends string> {
  valor: T;
  nome: string;
}

export interface PropsDoSeletor<T extends string> {
  descricao: string;
  valor: T;
  opcoes: Opcao<T>[];
  aoEscolher: (valor: T) => void;
}

/** Lista de opções no celular. Na Web, `Seletor.web.tsx` usa o <select> do navegador. */
export function Seletor<T extends string>({
  descricao,
  valor,
  opcoes,
  aoEscolher,
}: PropsDoSeletor<T>) {
  const cores = useCores();
  const altura = useAlturaDoControle();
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
          { minHeight: altura, borderColor: cores.borda, backgroundColor: cores.campo },
        ]}
      >
        <Texto forte numberOfLines={1}>{`${escolhida?.nome ?? descricao} ▾`}</Texto>
      </Pressable>
      <Modal
        visible={aberto}
        transparent
        animationType="fade"
        onRequestClose={() => definirAberto(false)}
      >
        <View style={estilos.tela}>
          {/* Atrás da lista, e não em volta: em volta, o VoiceOver leria tudo como um botão só. */}
          <Pressable
            aria-label={t('Fechar')}
            style={[StyleSheet.absoluteFill, estilos.cortina]}
            onPress={() => definirAberto(false)}
          />
          <View style={[estilos.lista, { backgroundColor: cores.opaco }]}>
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
        </View>
      </Modal>
    </>
  );
}

const estilos = StyleSheet.create({
  campo: {
    paddingHorizontal: 11,
    borderWidth: 1,
    borderRadius: RAIO,
    justifyContent: 'center',
    flexShrink: 1,
  },
  tela: { flex: 1, justifyContent: 'center', padding: 24 },
  cortina: { backgroundColor: CORTINA },
  lista: { maxHeight: '80%', borderRadius: RAIO, overflow: 'hidden' },
  opcao: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 18, borderBottomWidth: 1 },
});
