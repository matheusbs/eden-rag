import { StyleSheet, View } from 'react-native';

import { ULTIMO_NIVEL_DA_TABELA, type Previsao } from '../dominio/niveis';
import { preverComTudo } from '../dominio/previsao';
import { formatarNumero } from '../dominio/texto';
import type { Estado } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { t } from '../idioma/idioma';
import { CampoDeNumero } from './CampoDeNumero';
import { useCores } from './tema';
import { Texto } from './Texto';

const descrever = ({ nivel, porcentagem }: Previsao) => t('nível {0} ({1}%)', nivel, porcentagem);

const descreverFinal = (somada: Previsao) =>
  somada.nivel === ULTIMO_NIVEL_DA_TABELA
    ? t('nível {0} ou mais', ULTIMO_NIVEL_DA_TABELA)
    : descrever(somada);

/** "nível 166 (12%)", ou nada sem o nível informado ou fora da tabela. */
export function descreverNivelFinal(estado: Estado, agora: number): string | undefined {
  const { previsao } = preverComTudo(estado, agora);
  return previsao ? descreverFinal(previsao.somada) : undefined;
}

/** Em que nível o personagem fica ao entregar as missões marcadas em todas as listas. */
export function PrevisaoDeNivel({
  estado,
  agora,
  executar,
}: {
  estado: Estado;
  agora: number;
  executar: Executar;
}) {
  const cores = useCores();
  const { personagem } = estado;
  const suave = { color: cores.suave };

  if (!personagem.nivel) {
    return (
      <Texto style={suave}>{t('Informe seu nível no topo para ver em qual você vai ficar.')}</Texto>
    );
  }
  const { exp, listas, previsao } = preverComTudo(estado, agora);
  if (!previsao) {
    return (
      <Texto style={suave}>
        {t('A tabela oficial de EXP vai só até o nível {0}.', ULTIMO_NIVEL_DA_TABELA)}
      </Texto>
    );
  }
  const { somada, umNivelPorMissao } = previsao;
  const mudaComLimite = descrever(somada) !== descrever(umNivelPorMissao);

  return (
    <View style={estilos.linha}>
      <View style={estilos.resultado}>
        <Texto style={{ color: cores.texto }}>
          {exp
            ? t('Com as marcadas em todas as listas, você fica no ')
            : t('Marque missões para ver o nível final. Agora: ')}
          <Texto forte style={{ color: cores.ouro }}>
            {descreverFinal(somada)}
          </Texto>
        </Texto>
        {listas > 1 ? (
          <Texto tamanho={13} style={suave}>
            {t('{0} de EXP base em {1} listas', formatarNumero(exp), listas)}
          </Texto>
        ) : null}
        {mudaComLimite ? (
          <Texto tamanho={13} style={suave}>
            {t('Se cada entrega subir no máximo 1 nível: {0}', descrever(umNivelPorMissao))}
          </Texto>
        ) : null}
      </View>
      <View style={estilos.atual}>
        <Texto tamanho={13} style={suave}>
          {t('EXP atual %')}
        </Texto>
        <CampoDeNumero
          descricao={t('Porcentagem de EXP no nível atual')}
          valor={personagem.progresso}
          aoConfirmar={(progresso) => executar({ tipo: 'mudarPersonagem', mudanca: { progresso } })}
          dica="0"
          digitos={2}
          opcional
        />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  resultado: { flex: 1 },
  atual: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
