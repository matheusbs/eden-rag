import { StyleSheet, View } from 'react-native';

import { INSTANCIAS, MISSOES_DE_ACESSO, TODAS_AS_MISSOES } from '../dados/catalogo';
import { nivelPermite } from '../dominio/requisitos';
import type { Estado } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { t, traduzirNome } from '../idioma/idioma';
import { Botao } from './Botao';
import { Texto } from './Texto';

/** Missões de acesso que fazem diferença no nível da pessoa. */
export function acessosDoNivel(estado: Estado): string[] {
  const uteis = new Set(
    [...INSTANCIAS, ...TODAS_AS_MISSOES]
      .filter((i) => !estado.foraDaLista.includes(i.id) && nivelPermite(i, estado.personagem.nivel))
      .map(({ acesso }) => acesso),
  );
  return MISSOES_DE_ACESSO.filter((acesso) => uteis.has(acesso));
}

interface Props {
  acessos: string[];
  feitos: string[];
  executar: Executar;
}

export function ListaDeAcessos({ acessos, feitos, executar }: Props) {
  return (
    <View style={estilos.lista}>
      <Texto suave style={estilos.explicacao}>
        {t('Missões de acesso que você já fez. Aparecem só as que o seu nível permite.')}
      </Texto>
      {acessos.map((acesso) => (
        <Botao
          key={acesso}
          titulo={traduzirNome(acesso)}
          ligado={feitos.includes(acesso)}
          aoPressionar={() => executar({ tipo: 'alternarAcesso', acesso })}
        />
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  lista: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  explicacao: { width: '100%' },
});
