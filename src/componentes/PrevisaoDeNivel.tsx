import { StyleSheet, View } from 'react-native';

import { MISSOES } from '../dados/catalogo';
import { calcularExp } from '../dominio/experiencia';
import { preverNivel, ULTIMO_NIVEL_DA_TABELA, type Previsao } from '../dominio/niveis';
import type { AbaDeMissao, Estado } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { t } from '../idioma/idioma';
import { CampoDeNumero } from './CampoDeNumero';
import { useCores } from './tema';
import { Texto } from './Texto';

const descrever = ({ nivel, porcentagem }: Previsao) => t('nível {0} ({1}%)', nivel, porcentagem);

function preverDaAba({ personagem, marcacoes, bonus }: Estado, aba: AbaDeMissao) {
  const ganhos = MISSOES[aba].flatMap((missao) => {
    const marcacao = marcacoes[missao.id];
    return marcacao ? [calcularExp(missao, marcacao, bonus[aba]).base] : [];
  });
  return { temMarcadas: ganhos.length > 0, previsao: preverNivel(personagem, ganhos) };
}

const descreverFinal = (somada: Previsao) =>
  somada.nivel === ULTIMO_NIVEL_DA_TABELA
    ? t('nível {0} ou mais', ULTIMO_NIVEL_DA_TABELA)
    : descrever(somada);

/** "nível 166 (12%)", ou nada sem o nível informado ou fora da tabela. */
export function descreverNivelFinal(estado: Estado, aba: AbaDeMissao): string | undefined {
  const { previsao } = preverDaAba(estado, aba);
  return previsao ? descreverFinal(previsao.somada) : undefined;
}

/** Em que nível o personagem fica ao entregar as missões marcadas da aba. */
export function PrevisaoDeNivel({
  aba,
  estado,
  executar,
}: {
  aba: AbaDeMissao;
  estado: Estado;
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
  const { temMarcadas, previsao } = preverDaAba(estado, aba);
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
          {temMarcadas
            ? t('Com as marcadas, você fica no ')
            : t('Marque missões para ver o nível final. Agora: ')}
          <Texto forte style={{ color: cores.ouro }}>
            {descreverFinal(somada)}
          </Texto>
        </Texto>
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
