import { useContext, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import {
  ABAS,
  itensDaAba,
  MISSOES_DE_ACESSO,
  INSTANCIAS,
  TODAS_AS_MISSOES,
} from '../dados/catalogo';
import { CLASSES } from '../dados/classes';
import { nomeDoAtivo, personagemAtivo, TAMANHO_DO_NOME, type Elenco } from '../dominio/elenco';
import { NIVEL_MAXIMO } from '../dominio/estado';
import { nivelPermite, resumirLiberados } from '../dominio/requisitos';
import type { Aba, Estado } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { AbasDoPainel } from './AbasDoPainel';
import { BarraDePersonagens } from './BarraDePersonagens';
import { Botao } from './Botao';
import { CampoDeNumero } from './CampoDeNumero';
import { ModalDeConfirmacao } from './ModalDeConfirmacao';
import { Secao } from './Secao';
import { Seletor } from './Seletor';
import { DentroDoPainel, FONTES, RAIO, useCores, useTelaLarga } from './tema';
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

type Painel = 'acessos' | 'personagem';

interface Props {
  elenco: Elenco;
  estado: Estado;
  executar: Executar;
}

export function Cabecalho({ elenco, estado, executar }: Props) {
  const cores = useCores();
  const telaLarga = useTelaLarga();
  const noPainel = useContext(DentroDoPainel);
  const [excluindo, definirExcluindo] = useState(false);
  const [painel, definirPainel] = useState<Painel | null>(null);
  const alternarPainel = (qual: Painel) => definirPainel(painel === qual ? null : qual);
  const { personagem, foraDaLista } = estado;
  const acessos = acessosDoNivel(estado);
  const feitos = acessos.filter((acesso) => personagem.acessos.includes(acesso)).length;

  const abas = ABAS.map((aba) => {
    const itens = itensDaAba(aba.id).filter((item) => !foraDaLista.includes(item.id));
    return {
      ...aba,
      liberados: personagem.nivel ? resumirLiberados(itens, personagem.nivel).liberados : undefined,
    };
  });
  const mudarAba = (aba: Aba) => executar({ tipo: 'mudarAba', aba });
  const titulo = (
    <Texto role="heading" tamanho={30} titulo style={estilos.titulo}>
      Quadro do Éden
    </Texto>
  );
  const barraDePersonagens = (
    <BarraDePersonagens
      elenco={elenco}
      editando={painel === 'personagem'}
      aoExcluir={() => definirExcluindo(true)}
      aoEditar={() => alternarPainel('personagem')}
      executar={executar}
    />
  );
  const camposDoPersonagem = (
    <View style={estilos.linha}>
      <CampoDeNumero
        descricao="Nível de base"
        valor={personagem.nivel}
        aoConfirmar={(nivel) => executar({ tipo: 'mudarPersonagem', mudanca: { nivel } })}
        dica="Nv."
        digitos={3}
      />
      {personagem.nivel > 0 && personagem.nivel < NIVEL_MAXIMO ? (
        <Botao
          titulo="+1"
          descricao="Subir um nível"
          aoPressionar={() =>
            executar({ tipo: 'mudarPersonagem', mudanca: { nivel: personagem.nivel + 1 } })
          }
        />
      ) : null}
      <Seletor
        descricao="Linha da classe"
        valor={personagem.classe}
        opcoes={OPCOES_DE_CLASSE}
        aoEscolher={(classe) => executar({ tipo: 'mudarPersonagem', mudanca: { classe } })}
      />
      <Botao
        titulo={`Acessos ${feitos}/${acessos.length}`}
        descricao={`Missões de acesso feitas: ${feitos} de ${acessos.length}`}
        ligado={painel === 'acessos'}
        aoPressionar={() => alternarPainel('acessos')}
      />
    </View>
  );
  const paineis = (
    <>
      {painel === 'personagem' ? (
        <View style={[estilos.painel, { borderColor: cores.linha }, noPainel && estilos.semMargem]}>
          <View style={[estilos.conteudo, estilos.acessos, noPainel && estilos.semMargem]}>
            <TextInput
              aria-label="Nome do personagem"
              value={personagemAtivo(elenco).nome}
              onChangeText={(nome) => executar({ tipo: 'renomearPersonagem', nome })}
              onSubmitEditing={() => definirPainel(null)}
              placeholder="Nome do personagem"
              placeholderTextColor={cores.suave}
              maxLength={TAMANHO_DO_NOME}
              autoCorrect={false}
              style={[
                estilos.nome,
                {
                  color: cores.texto,
                  borderColor: cores.borda,
                  backgroundColor: cores.campo,
                },
              ]}
            />
            <Botao titulo="Pronto" aoPressionar={() => definirPainel(null)} />
          </View>
        </View>
      ) : null}
      <ModalDeConfirmacao
        aberto={excluindo}
        titulo={`Excluir ${nomeDoAtivo(elenco)}?`}
        mensagem="As marcações, os registros e tudo mais deste personagem serão apagados. Não dá para desfazer."
        confirmacao="Excluir personagem"
        aoConfirmar={() => executar({ tipo: 'excluirPersonagem' })}
        aoCancelar={() => definirExcluindo(false)}
      />
      {painel === 'acessos' ? (
        <ScrollView
          style={[estilos.painel, { borderColor: cores.linha }, noPainel && estilos.semMargem]}
          contentContainerStyle={[estilos.conteudo, estilos.acessos, noPainel && estilos.semMargem]}
        >
          <Texto suave style={estilos.explicacao}>
            Missões de acesso que você já fez. Aparecem só as que o seu nível permite.
          </Texto>
          {acessos.map((acesso) => (
            <Botao
              key={acesso}
              titulo={acesso}
              ligado={personagem.acessos.includes(acesso)}
              aoPressionar={() => executar({ tipo: 'alternarAcesso', acesso })}
            />
          ))}
        </ScrollView>
      ) : null}
    </>
  );

  if (noPainel) {
    return (
      <View>
        <View style={estilos.topoDoPainel}>{titulo}</View>
        <Secao titulo="Personagem">
          <View style={estilos.linha}>{barraDePersonagens}</View>
          {camposDoPersonagem}
          {paineis}
        </Secao>
        <Secao
          titulo="Listas"
          nota={personagem.nivel ? `liberadas no nível ${personagem.nivel}` : undefined}
        >
          <AbasDoPainel abas={abas} ativa={estado.aba} aoEscolher={mudarAba} />
        </Secao>
      </View>
    );
  }
  return (
    <View>
      <View style={estilos.conteudo}>
        <View style={estilos.linha}>
          {telaLarga ? titulo : null}
          {barraDePersonagens}
        </View>
        <View style={telaLarga ? estilos.linhaInvertida : estilos.coluna}>
          {camposDoPersonagem}
          <ScrollView
            horizontal
            role="tablist"
            showsHorizontalScrollIndicator={false}
            style={estilos.listaDeAbas}
            contentContainerStyle={estilos.abas}
          >
            {abas.map(({ id, nome, nomeCurto, liberados }) => (
              <Botao
                key={id}
                papel="tab"
                titulo={
                  telaLarga && liberados !== undefined ? `${nomeCurto} ${liberados}` : nomeCurto
                }
                descricao={nome}
                ligado={estado.aba === id}
                aoPressionar={() => mudarAba(id)}
              />
            ))}
          </ScrollView>
        </View>
      </View>
      {paineis}
    </View>
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    width: '100%',
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 6,
  },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  /** Na tela larga os campos do personagem ficam à direita das abas. */
  linhaInvertida: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  coluna: { gap: 6 },
  topoDoPainel: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8 },
  /** O bloco do painel já tem as margens. */
  semMargem: { paddingHorizontal: 0, borderBottomWidth: 0 },
  listaDeAbas: { flexGrow: 1, flexShrink: 1 },
  titulo: { marginRight: 10 },
  abas: { gap: 6 },
  painel: { flexGrow: 0, maxHeight: 260, borderBottomWidth: 1 },
  acessos: { flexDirection: 'row', flexWrap: 'wrap', paddingBottom: 12 },
  explicacao: { width: '100%' },
  nome: {
    flexGrow: 1,
    minWidth: 200,
    maxWidth: 320,
    minHeight: 40,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: RAIO,
    fontFamily: FONTES.texto,
    fontSize: 16,
  },
});
