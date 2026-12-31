import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { BONUS_MAXIMO_DO_SERVIDOR } from '../dominio/estado';
import { percentuaisDeBonus } from '../dominio/experiencia';
import type { AbaDeMissao, Bonus } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { t, traduzirOpcoes } from '../idioma/idioma';
import { Botao } from './Botao';
import { CampoDeNumero } from './CampoDeNumero';
import { Seletor } from './Seletor';
import { Texto } from './Texto';

const MANUAIS = [
  { valor: '0', nome: 'Não' },
  { valor: '50', nome: '+50%' },
  { valor: '100', nome: '+100%' },
  { valor: '200', nome: '+200%' },
];
const OUTRO = 'outro';
const BONUS_DO_SERVIDOR = ['0', '10', '50', '100', '200', '300'];
const OPCOES_DO_SERVIDOR = [
  ...BONUS_DO_SERVIDOR.map((valor) => ({
    valor,
    nome: valor === '0' ? t('Normal') : `+${valor}%`,
  })),
  { valor: OUTRO, nome: 'Outro' },
];

/** O nome à esquerda e a caixa dele à direita. */
function Campo({ nome, children }: { nome: string; children: ReactNode }) {
  return (
    <View style={estilos.campo}>
      <Texto style={estilos.nome}>{nome}</Texto>
      {children}
    </View>
  );
}

interface Props {
  aba: AbaDeMissao;
  bonus: Bonus;
  executar: Executar;
}

/** Manual, servidor e biscoiteira da aba. */
export function CamposDeBonus({ aba, bonus, executar }: Props) {
  const [escolheuOutro, definirEscolheuOutro] = useState(false);
  const servidor = String(bonus.servidor);
  const usaOutro = escolheuOutro || !BONUS_DO_SERVIDOR.includes(servidor);
  const mudar = (mudanca: Partial<Bonus>) => executar({ tipo: 'mudarBonus', aba, mudanca });
  return (
    <View style={estilos.campos}>
      <Campo nome={t('Manual base')}>
        <Seletor
          descricao={t('Manual de EXP de base')}
          valor={String(bonus.manualBase)}
          opcoes={traduzirOpcoes(MANUAIS)}
          aoEscolher={(valor) => mudar({ manualBase: Number(valor) })}
        />
      </Campo>
      <Campo nome={t('Manual classe')}>
        <Seletor
          descricao={t('Manual de EXP de classe')}
          valor={String(bonus.manualClasse)}
          opcoes={traduzirOpcoes(MANUAIS)}
          aoEscolher={(valor) => mudar({ manualClasse: Number(valor) })}
        />
      </Campo>
      <Campo nome={t('Servidor Freya')}>
        <Seletor
          descricao={t('Bônus do servidor Freya')}
          valor={usaOutro ? OUTRO : servidor}
          opcoes={traduzirOpcoes(OPCOES_DO_SERVIDOR)}
          aoEscolher={(valor) => {
            definirEscolheuOutro(valor === OUTRO);
            if (valor !== OUTRO) mudar({ servidor: Number(valor) });
          }}
        />
        {usaOutro ? (
          <CampoDeNumero
            descricao={t('Bônus do servidor em porcentagem')}
            valor={bonus.servidor}
            aoConfirmar={(valor) => mudar({ servidor: valor })}
            dica="%"
            digitos={String(BONUS_MAXIMO_DO_SERVIDOR).length}
          />
        ) : null}
      </Campo>
      <Botao
        titulo={t('Biscoiteira +5%')}
        descricao={t('Kafra dos Biscoitos: +5% de EXP de classe')}
        ligado={bonus.biscoiteira}
        aoPressionar={() => mudar({ biscoiteira: !bonus.biscoiteira })}
      />
    </View>
  );
}

/** Diz, com o bloco fechado, o que está valendo. */
export function descreverBonus(bonus: Bonus): string {
  const { base, classe } = percentuaisDeBonus(bonus);
  return base || classe ? t('+{0}% base, +{1}% classe', base, classe) : t('nenhum');
}

const estilos = StyleSheet.create({
  campos: { gap: 8 },
  campo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  nome: { flex: 1 },
});
