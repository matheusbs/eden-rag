import { Pressable, StyleSheet } from 'react-native';

import { BotaoTirarOuVoltar } from './BotaoTirarOuVoltar';
import { CaixaDeMarcar, type SituacaoDaCaixa } from './CaixaDeMarcar';
import { aoTeclarEspaco } from './teclado';
import { useCores } from './tema';
import { Texto } from './Texto';
import { Vidro } from './Vidro';
import { t } from '../idioma/idioma';

interface Props {
  nome: string;
  resumo: string;
  aberto: boolean;
  aoAlternar: () => void;
  aoTirarOuVoltar: () => void;
  /** É um grupo de “Não quero fazer”. */
  foraDaLista?: boolean;
  /** Ausente nos grupos de instâncias e em “Não quero fazer”, que não têm marcação. */
  marcacao?: { situacao: SituacaoDaCaixa; aoMarcar: () => void };
}

export function CabecalhoDeGrupo({
  nome,
  resumo,
  aberto,
  aoAlternar,
  aoTirarOuVoltar,
  foraDaLista = false,
  marcacao,
}: Props) {
  const cores = useCores();
  return (
    <Vidro forte style={[estilos.grupo, { borderColor: cores.borda }]}>
      {marcacao ? (
        <Pressable
          role="checkbox"
          aria-checked={marcacao.situacao}
          aria-label={t('Marcar {0}', nome)}
          hitSlop={10}
          onPress={marcacao.aoMarcar}
          {...aoTeclarEspaco(marcacao.aoMarcar)}
        >
          <CaixaDeMarcar marcada={marcacao.situacao} />
        </Pressable>
      ) : null}
      <Pressable
        role="button"
        aria-expanded={aberto}
        aria-label={`${nome}, ${resumo}`}
        onPress={aoAlternar}
        style={estilos.titulo}
      >
        <Texto tamanho={17} forte style={{ color: cores.texto }}>
          {`${aberto ? '▾' : '▸'} ${nome}`}
        </Texto>
        <Texto tamanho={13} style={{ color: cores.suave }}>
          {resumo}
        </Texto>
      </Pressable>
      <BotaoTirarOuVoltar
        foraDaLista={foraDaLista}
        descricao={`${foraDaLista ? t('Adicionar o grupo de volta') : t('Não quero fazer o grupo inteiro')}: ${nome}`}
        forte
        aoPressionar={aoTirarOuVoltar}
      />
    </Vidro>
  );
}

const estilos = StyleSheet.create({
  grupo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 8,
    minHeight: 48,
    borderBottomWidth: 1,
  },
  titulo: {
    flex: 1,
    minHeight: 46,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    alignContent: 'center',
    columnGap: 10,
  },
});
