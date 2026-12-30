import { StyleSheet, View } from 'react-native';

import { MISSOES } from '../dados/catalogo';
import { calcularExp } from '../dominio/experiencia';
import { preverNivel, ULTIMO_NIVEL_DA_TABELA, type Previsao } from '../dominio/niveis';
import type { AbaDeMissao, Estado } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { CampoDeNumero } from './CampoDeNumero';
import { useCores } from './tema';
import { Texto } from './Texto';

const descrever = ({ nivel, porcentagem }: Previsao) => `nível ${nivel} (${porcentagem}%)`;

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
  const { personagem, marcacoes } = estado;
  const suave = { color: cores.suaveNaMadeira };

  if (!personagem.nivel) {
    return <Texto style={suave}>Informe seu nível no topo para ver em qual você vai ficar.</Texto>;
  }
  const ganhos = MISSOES[aba].flatMap((missao) => {
    const marcacao = marcacoes[missao.id];
    return marcacao ? [calcularExp(missao, marcacao, estado.bonus[aba]).base] : [];
  });
  const previsao = preverNivel(personagem, ganhos);
  if (!previsao) {
    return (
      <Texto style={suave}>
        {`A tabela oficial de EXP vai só até o nível ${ULTIMO_NIVEL_DA_TABELA}.`}
      </Texto>
    );
  }
  const { somada, umNivelPorMissao } = previsao;
  const mudaComLimite = descrever(somada) !== descrever(umNivelPorMissao);
  const chegouAoFim = somada.nivel === ULTIMO_NIVEL_DA_TABELA;

  return (
    <View style={estilos.linha}>
      <View style={estilos.resultado}>
        <Texto style={{ color: cores.textoNaMadeira }}>
          {ganhos.length ? 'Com as marcadas, você fica no ' : 'Marque missões para ver o nível final. Agora: '}
          <Texto forte style={{ color: cores.ouro }}>
            {chegouAoFim ? `nível ${ULTIMO_NIVEL_DA_TABELA} ou mais` : descrever(somada)}
          </Texto>
        </Texto>
        {mudaComLimite ? (
          <Texto tamanho={13} style={suave}>
            {`Se cada entrega subir no máximo 1 nível: ${descrever(umNivelPorMissao)}`}
          </Texto>
        ) : null}
      </View>
      <View style={estilos.atual}>
        <Texto tamanho={13} style={suave}>
          EXP atual %
        </Texto>
        <CampoDeNumero
          descricao="Porcentagem de EXP no nível atual"
          valor={personagem.progresso}
          aoConfirmar={(progresso) => executar({ tipo: 'mudarPersonagem', mudanca: { progresso } })}
          dica="0"
          digitos={2}
          sobreMadeira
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
