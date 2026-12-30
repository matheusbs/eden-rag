import { Keyboard, StyleSheet, View } from 'react-native';

import { LIMITE_DE_PERSONAGENS, nomeDeExibicao, type Elenco } from '../dominio/elenco';
import type { Executar } from '../estado/useQuadro';
import { Botao } from './Botao';
import { Seletor } from './Seletor';

interface Props {
  elenco: Elenco;
  painel: 'personagem' | 'excluir' | null;
  aoEditar: () => void;
  aoExcluir: () => void;
  executar: Executar;
}

/** Escolhe o personagem aberto; cada um guarda as próprias informações. */
export function BarraDePersonagens({ elenco, painel, aoEditar, aoExcluir, executar }: Props) {
  const { ativo, personagens } = elenco;
  /** Sair do campo antes confirma, no personagem certo, o que ainda estava sendo digitado. */
  const mudarDePersonagem: Executar = (acao) => {
    Keyboard.dismiss();
    executar(acao);
  };
  const opcoes = personagens.map((personagem, posicao) => {
    const { nivel } = personagem.quadro.estado.personagem;
    const nome = nomeDeExibicao(personagem, posicao);
    return { valor: personagem.id, nome: nivel ? `${nome} · ${nivel}` : nome };
  });
  return (
    <View style={estilos.barra}>
      <Seletor
        descricao="Personagem"
        valor={ativo}
        opcoes={opcoes}
        aoEscolher={(id) => mudarDePersonagem({ tipo: 'trocarPersonagem', id })}
        sobreMadeira
      />
      <Botao
        titulo="✎"
        descricao="Editar o nome do personagem"
        ligado={painel === 'personagem'}
        sobreMadeira
        aoPressionar={aoEditar}
      />
      <Botao
        titulo="Excluir"
        descricao="Excluir este personagem"
        ligado={painel === 'excluir'}
        desativado={personagens.length === 1}
        sobreMadeira
        aoPressionar={aoExcluir}
      />
      <Botao
        titulo="+ Novo"
        descricao="Criar outro personagem"
        desativado={personagens.length >= LIMITE_DE_PERSONAGENS}
        sobreMadeira
        aoPressionar={() => mudarDePersonagem({ tipo: 'criarPersonagem' })}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
});
