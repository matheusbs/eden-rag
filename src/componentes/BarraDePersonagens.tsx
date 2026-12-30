import { ScrollView, StyleSheet } from 'react-native';

import { LIMITE_DE_PERSONAGENS, nomeDeExibicao, type Elenco } from '../dominio/elenco';
import type { Executar } from '../estado/useQuadro';
import { Botao } from './Botao';

interface Props {
  elenco: Elenco;
  editando: boolean;
  aoEditar: () => void;
  executar: Executar;
}

/** Um toque troca de personagem; cada um guarda as próprias informações. */
export function BarraDePersonagens({ elenco, editando, aoEditar, executar }: Props) {
  const { ativo, personagens } = elenco;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={estilos.barra}
      contentContainerStyle={estilos.conteudo}
    >
      {personagens.map((personagem, posicao) => {
        const { nivel } = personagem.quadro.estado.personagem;
        const nome = nomeDeExibicao(personagem, posicao);
        return (
          <Botao
            key={personagem.id}
            titulo={nivel ? `${nome} · ${nivel}` : nome}
            descricao={`Usar o personagem ${nome}`}
            ligado={personagem.id === ativo}
            sobreMadeira
            aoPressionar={() => executar({ tipo: 'trocarPersonagem', id: personagem.id })}
          />
        );
      })}
      <Botao
        titulo="✎"
        descricao="Editar o nome do personagem"
        ligado={editando}
        sobreMadeira
        aoPressionar={aoEditar}
      />
      <Botao
        titulo="+ Personagem"
        descricao="Criar outro personagem"
        desativado={personagens.length >= LIMITE_DE_PERSONAGENS}
        sobreMadeira
        aoPressionar={() => executar({ tipo: 'criarPersonagem' })}
      />
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  barra: { flexGrow: 1, flexShrink: 1 },
  conteudo: { gap: 6 },
});
