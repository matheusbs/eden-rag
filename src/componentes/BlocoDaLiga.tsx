import { StyleSheet, View } from 'react-native';

import { resumirLiga, TOTAL_DE_CACADAS } from '../dominio/liga';
import { contar, formatarNumero } from '../dominio/texto';
import type { Estado } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { t } from '../idioma/idioma';
import { Botao } from './Botao';
import { Texto } from './Texto';

interface Props {
  estado: Estado;
  agora: number;
  executar: Executar;
}

/** O que a Liga dos Desbravadores rendeu hoje e no total. */
export function BlocoDaLiga({ estado, agora, executar }: Props) {
  const liga = resumirLiga(estado.liga, agora);
  return (
    <View style={estilos.bloco}>
      <Texto>
        {t(
          'Hoje: {0} de {1} missões, {2} e {3} EXP · Total: {4}',
          liga.cacadasHoje,
          TOTAL_DE_CACADAS,
          contar(liga.moedasHoje, 'moeda', 'moedas'),
          formatarNumero(liga.expHoje),
          contar(liga.moedasNoTotal, 'moeda', 'moedas'),
        )}
      </Texto>
      <Botao
        titulo={t('Somar ao registrar')}
        descricao={t('Ao registrar uma instância, marcar também a missão da Liga')}
        ligado={estado.somarLigaAoRegistrar}
        aoPressionar={() => executar({ tipo: 'alternarSomaDaLiga' })}
      />
    </View>
  );
}

const estilos = StyleSheet.create({ bloco: { gap: 8, alignItems: 'flex-start' } });
