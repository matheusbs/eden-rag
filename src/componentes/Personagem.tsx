import { useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { INSTANCIAS, MISSOES_DE_ACESSO, TODAS_AS_MISSOES } from '../dados/catalogo';
import { CLASSES } from '../dados/classes';
import {
  LIMITE_DE_PERSONAGENS,
  nomeDeExibicao,
  nomeDoAtivo,
  personagemAtivo,
  TAMANHO_DO_NOME,
  type Elenco,
} from '../dominio/elenco';
import { NIVEL_MAXIMO } from '../dominio/estado';
import { nivelPermite } from '../dominio/requisitos';
import type { Estado } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { t, traduzirNome, traduzirOpcoes } from '../idioma/idioma';
import { Botao } from './Botao';
import { BotaoComConfirmacao } from './BotaoComConfirmacao';
import { CampoDeNumero } from './CampoDeNumero';
import { ModalDeConfirmacao } from './ModalDeConfirmacao';
import { Seletor } from './Seletor';
import { SeletorDeIdioma } from './SeletorDeIdioma';
import { FONTES, RAIO, useAlturaDoControle, useCores, useTemPainel } from './tema';
import { Texto } from './Texto';

const OPCOES_DE_CLASSE = [
  { valor: '', nome: 'Classe' },
  ...[...CLASSES.keys()].map((classe) => ({ valor: classe, nome: classe })),
];

/** Missões de acesso que fazem diferença no nível da pessoa. */
function acessosDoNivel(estado: Estado): string[] {
  const uteis = new Set(
    [...INSTANCIAS, ...TODAS_AS_MISSOES]
      .filter((i) => !estado.foraDaLista.includes(i.id) && nivelPermite(i, estado.personagem.nivel))
      .map(({ acesso }) => acesso),
  );
  return MISSOES_DE_ACESSO.filter((acesso) => uteis.has(acesso));
}

interface Props {
  elenco: Elenco;
  estado: Estado;
  aoResetar: () => void;
  executar: Executar;
}

/**
 * Quem está jogando. O personagem e o nível ficam sempre à vista; na tela estreita,
 * o que se muda pouco (classe, acessos, nome) abre no botão de editar.
 */
export function Personagem({ elenco, estado, aoResetar, executar }: Props) {
  const cores = useCores();
  const altura = useAlturaDoControle();
  const temPainel = useTemPainel();
  const [editando, definirEditando] = useState(false);
  const [acessosAbertos, definirAcessosAbertos] = useState(false);
  const [excluindo, definirExcluindo] = useState(false);
  const { personagem } = estado;
  const { ativo, personagens } = elenco;

  /** Sair do campo antes confirma, no personagem certo, o que ainda estava sendo digitado. */
  const mudarDePersonagem: Executar = (acao) => {
    Keyboard.dismiss();
    executar(acao);
  };

  const seletor = (
    <View style={estilos.flexivel}>
      <Seletor
        descricao={t('Personagem')}
        valor={ativo}
        opcoes={personagens.map((item, posicao) => {
          const { nivel } = item.quadro.estado.personagem;
          const nome = nomeDeExibicao(item, posicao);
          return { valor: item.id, nome: nivel ? `${nome} · ${nivel}` : nome };
        })}
        aoEscolher={(id) => mudarDePersonagem({ tipo: 'trocarPersonagem', id })}
      />
    </View>
  );
  const nivel = (
    <>
      <CampoDeNumero
        descricao={t('Nível de base')}
        valor={personagem.nivel}
        aoConfirmar={(valor) => executar({ tipo: 'mudarPersonagem', mudanca: { nivel: valor } })}
        dica={t('Nv.')}
        digitos={3}
      />
      {personagem.nivel > 0 && personagem.nivel < NIVEL_MAXIMO ? (
        <Botao
          titulo="+1"
          descricao={t('Subir um nível')}
          aoPressionar={() =>
            executar({ tipo: 'mudarPersonagem', mudanca: { nivel: personagem.nivel + 1 } })
          }
        />
      ) : null}
    </>
  );
  const editar = (
    <Botao
      titulo="✎"
      descricao={t('Editar o personagem')}
      ligado={editando}
      aoPressionar={() => definirEditando(!editando)}
    />
  );
  const excluir = (
    <Botao
      titulo={t('Excluir')}
      descricao={t('Excluir este personagem')}
      desativado={personagens.length === 1}
      aoPressionar={() => definirExcluindo(true)}
    />
  );
  const novo = (
    <Botao
      titulo={t('+ Novo')}
      descricao={t('Criar outro personagem')}
      desativado={personagens.length >= LIMITE_DE_PERSONAGENS}
      aoPressionar={() => mudarDePersonagem({ tipo: 'criarPersonagem' })}
    />
  );

  const acessos = acessosDoNivel(estado);
  const feitos = acessos.filter((acesso) => personagem.acessos.includes(acesso)).length;
  const classeEAcessos = (
    <>
      <View style={estilos.flexivel}>
        <Seletor
          descricao={t('Linha da classe')}
          valor={personagem.classe}
          opcoes={traduzirOpcoes(OPCOES_DE_CLASSE)}
          aoEscolher={(classe) => executar({ tipo: 'mudarPersonagem', mudanca: { classe } })}
        />
      </View>
      <Botao
        titulo={t('Acessos {0}/{1}', feitos, acessos.length)}
        descricao={t('Missões de acesso feitas: {0} de {1}', feitos, acessos.length)}
        ligado={acessosAbertos}
        aoPressionar={() => definirAcessosAbertos(!acessosAbertos)}
      />
    </>
  );
  const listaDeAcessos = acessosAbertos ? (
    <View style={estilos.acessos}>
      <Texto suave style={estilos.explicacao}>
        {t('Missões de acesso que você já fez. Aparecem só as que o seu nível permite.')}
      </Texto>
      {acessos.map((acesso) => (
        <Botao
          key={acesso}
          titulo={traduzirNome(acesso)}
          ligado={personagem.acessos.includes(acesso)}
          aoPressionar={() => executar({ tipo: 'alternarAcesso', acesso })}
        />
      ))}
    </View>
  ) : null;
  const campoDoNome = (
    <TextInput
      aria-label={t('Nome do personagem')}
      value={personagemAtivo(elenco).nome}
      onChangeText={(nome) => executar({ tipo: 'renomearPersonagem', nome })}
      onSubmitEditing={() => definirEditando(false)}
      placeholder={t('Nome do personagem')}
      placeholderTextColor={cores.suave}
      maxLength={TAMANHO_DO_NOME}
      autoCorrect={false}
      style={[
        estilos.nome,
        {
          minHeight: altura,
          color: cores.texto,
          borderColor: cores.borda,
          backgroundColor: cores.campo,
        },
      ]}
    />
  );
  const modal = (
    <ModalDeConfirmacao
      aberto={excluindo}
      titulo={t('Excluir {0}?', nomeDoAtivo(elenco))}
      mensagem={t(
        'As marcações, os registros e tudo mais deste personagem serão apagados. Não dá para desfazer.',
      )}
      confirmacao={t('Excluir personagem')}
      aoConfirmar={() => executar({ tipo: 'excluirPersonagem' })}
      aoCancelar={() => definirExcluindo(false)}
    />
  );

  if (temPainel) {
    return (
      <>
        <View style={estilos.linha}>
          {seletor}
          {editar}
          {excluir}
          {novo}
        </View>
        {editando ? campoDoNome : null}
        <View style={estilos.linha}>
          {nivel}
          {classeEAcessos}
        </View>
        {listaDeAcessos}
        {modal}
      </>
    );
  }
  return (
    <>
      <View style={estilos.linha}>
        {seletor}
        {nivel}
        {editar}
      </View>
      {editando ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={estilos.edicao}
          contentContainerStyle={estilos.camposDaEdicao}
        >
          <View style={estilos.linha}>{classeEAcessos}</View>
          <SeletorDeIdioma />
          {listaDeAcessos}
          {campoDoNome}
          <View style={[estilos.linha, estilos.quebra]}>
            {novo}
            {excluir}
            <BotaoComConfirmacao
              titulo={t('Resetar tudo')}
              confirmacao={t('Apagar tudo de {0}', nomeDoAtivo(elenco))}
              aoConfirmar={aoResetar}
            />
          </View>
        </ScrollView>
      ) : null}
      {modal}
    </>
  );
}

const estilos = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  quebra: { flexWrap: 'wrap' },
  flexivel: { flex: 1 },
  edicao: { flexGrow: 0, maxHeight: 320 },
  camposDaEdicao: { gap: 8 },
  acessos: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  explicacao: { width: '100%' },
  nome: {
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: RAIO,
    fontFamily: FONTES.texto,
    fontSize: 16,
  },
});
