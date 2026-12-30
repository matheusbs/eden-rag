import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ABAS, itensDaAba, MISSOES_DE_ACESSO, INSTANCIAS, MISSOES } from '../dados/catalogo';
import { CLASSES } from '../dados/classes';
import { nomeDoAtivo, personagemAtivo, TAMANHO_DO_NOME, type Elenco } from '../dominio/elenco';
import { NIVEL_MAXIMO } from '../dominio/estado';
import { nivelPermite, resumirLiberados } from '../dominio/requisitos';
import type { Estado } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { BarraDePersonagens } from './BarraDePersonagens';
import { Botao } from './Botao';
import { CampoDeNumero } from './CampoDeNumero';
import { Seletor } from './Seletor';
import { LARGURA_MAXIMA, useCores, useTelaLarga } from './tema';
import { Texto } from './Texto';

const OPCOES_DE_CLASSE = [
  { valor: '', nome: 'Classe' },
  ...[...CLASSES.keys()].map((classe) => ({ valor: classe, nome: classe })),
];

/** Missões de acesso que fazem diferença no nível da pessoa. */
function acessosDoNivel(estado: Estado): string[] {
  const uteis = new Set(
    [...INSTANCIAS, ...MISSOES.eden]
      .filter((i) => !estado.foraDaLista.includes(i.id) && nivelPermite(i, estado.personagem.nivel))
      .map(({ acesso }) => acesso),
  );
  return MISSOES_DE_ACESSO.filter((acesso) => uteis.has(acesso));
}

type Painel = 'acessos' | 'personagem' | 'excluir';

interface Props {
  elenco: Elenco;
  estado: Estado;
  executar: Executar;
}

export function Cabecalho({ elenco, estado, executar }: Props) {
  const cores = useCores();
  const telaLarga = useTelaLarga();
  const [painel, definirPainel] = useState<Painel | null>(null);
  const alternarPainel = (qual: Painel) =>
    definirPainel(painel === qual ? null : qual);
  const { personagem, foraDaLista } = estado;
  const acessos = acessosDoNivel(estado);
  const feitos = acessos.filter((acesso) => personagem.acessos.includes(acesso)).length;

  return (
    <View>
      <View style={{ backgroundColor: cores.madeira }}>
        <View style={estilos.conteudo}>
          <View style={estilos.linha}>
            {telaLarga ? (
              <Texto role="heading" tamanho={28} forte style={[estilos.titulo, { color: '#ffffff' }]}>
                Quadro do Éden
              </Texto>
            ) : null}
            <BarraDePersonagens
              elenco={elenco}
              painel={painel === 'acessos' ? null : painel}
              aoExcluir={() => alternarPainel('excluir')}
              aoEditar={() => alternarPainel('personagem')}
              executar={executar}
            />
          </View>
          <View style={telaLarga ? estilos.linhaInvertida : estilos.coluna}>
            <View style={estilos.linha}>
              <CampoDeNumero
                descricao="Nível de base"
                valor={personagem.nivel}
                aoConfirmar={(nivel) => executar({ tipo: 'mudarPersonagem', mudanca: { nivel } })}
                dica="Nv."
                digitos={3}
                sobreMadeira
              />
              {personagem.nivel > 0 && personagem.nivel < NIVEL_MAXIMO ? (
                <Botao
                  titulo="+1"
                  descricao="Subir um nível"
                  sobreMadeira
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
                sobreMadeira
              />
              <Botao
                titulo={`Acessos ${feitos}/${acessos.length}`}
                descricao={`Missões de acesso feitas: ${feitos} de ${acessos.length}`}
                ligado={painel === 'acessos'}
                sobreMadeira
                aoPressionar={() => alternarPainel('acessos')}
              />
            </View>
            <ScrollView
              horizontal
              role="tablist"
              showsHorizontalScrollIndicator={false}
              style={estilos.listaDeAbas}
              contentContainerStyle={estilos.abas}
            >
              {ABAS.map(({ id, nome, nomeCurto }) => {
                const itens = itensDaAba(id).filter((item) => !foraDaLista.includes(item.id));
                const liberados = personagem.nivel
                  ? ` ${resumirLiberados(itens, personagem.nivel).liberados}`
                  : '';
                return (
                  <Botao
                    key={id}
                    papel="tab"
                    titulo={telaLarga ? `${nome}${liberados}` : nomeCurto}
                    descricao={nome}
                    ligado={estado.aba === id}
                    sobreMadeira
                    aoPressionar={() => executar({ tipo: 'mudarAba', aba: id })}
                  />
                );
              })}
            </ScrollView>
          </View>
        </View>
      </View>
      {painel === 'personagem' ? (
        <View style={[estilos.painel, { borderColor: cores.linha }]}>
          <View style={[estilos.conteudo, estilos.acessos]}>
            <TextInput
              aria-label="Nome do personagem"
              value={personagemAtivo(elenco).nome}
              onChangeText={(nome) => executar({ tipo: 'renomearPersonagem', nome })}
              onSubmitEditing={() => definirPainel(null)}
              placeholder="Nome do personagem"
              placeholderTextColor={cores.suave}
              maxLength={TAMANHO_DO_NOME}
              autoCorrect={false}
              style={[estilos.nome, { color: cores.texto, borderColor: cores.linha }]}
            />
            <Botao titulo="Pronto" aoPressionar={() => definirPainel(null)} />
          </View>
        </View>
      ) : null}
      {painel === 'excluir' ? (
        <View style={[estilos.painel, { borderColor: cores.linha }]}>
          <View style={[estilos.conteudo, estilos.acessos]}>
            <Texto style={estilos.explicacao}>
              {`Excluir ${nomeDoAtivo(elenco)}? As marcações, os registros e tudo mais dele serão apagados, sem volta.`}
            </Texto>
            <Botao titulo="Cancelar" aoPressionar={() => definirPainel(null)} />
            <Botao
              titulo="Excluir personagem"
              destaque
              aoPressionar={() => executar({ tipo: 'excluirPersonagem' })}
            />
          </View>
        </View>
      ) : null}
      {painel === 'acessos' ? (
        <ScrollView
          style={[estilos.painel, { borderColor: cores.linha }]}
          contentContainerStyle={[estilos.conteudo, estilos.acessos]}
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
    </View>
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    width: '100%',
    maxWidth: LARGURA_MAXIMA,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 6,
  },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  /** Na tela larga os campos do personagem ficam à direita das abas. */
  linhaInvertida: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  coluna: { gap: 6 },
  listaDeAbas: { flexGrow: 1, flexShrink: 1 },
  titulo: { marginRight: 10, fontFamily: 'serif' },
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
    borderRadius: 8,
    fontSize: 16,
  },
});
