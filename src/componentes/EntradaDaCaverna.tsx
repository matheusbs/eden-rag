import { StyleSheet } from 'react-native';

import type { Entrada } from '../dados/entradas';
import { t, traduzirNome } from '../idioma/idioma';
import { Botao } from './Botao';
import { BotaoDeMapa } from './BotaoDeMapa';
import { useCores } from './tema';
import { Texto } from './Texto';
import { Vidro } from './Vidro';

interface Props {
  caverna: string;
  entrada: Entrada;
  /** Ausente nas cavernas em que basta entrar. */
  aoLiberar?: () => void;
}

/** Por onde começar numa caverna que o personagem ainda não liberou. */
export function EntradaDaCaverna({ caverna, entrada, aoLiberar }: Props) {
  const cores = useCores();
  return (
    <Vidro forte style={[estilos.entrada, { borderColor: cores.linha }]}>
      <Texto
        suave
      >{`${aoLiberar ? t('Missão de acesso') : t('Entrada')}: ${traduzirNome(entrada.onde)}`}</Texto>
      <BotaoDeMapa posicao={entrada.posicao} />
      {aoLiberar ? (
        <Botao
          titulo={t('Já tenho acesso')}
          descricao={`Já tenho acesso: ${caverna}`}
          aoPressionar={aoLiberar}
          style={estilos.botao}
        />
      ) : null}
    </Vidro>
  );
}

const estilos = StyleSheet.create({
  entrada: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderBottomWidth: 1,
  },
  botao: { minHeight: 34, marginLeft: 'auto' },
});
