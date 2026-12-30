import { useContext, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { BONUS_MAXIMO_DO_SERVIDOR } from '../dominio/estado';
import { percentuaisDeBonus } from '../dominio/experiencia';
import type { AbaDeMissao, Bonus } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { Botao } from './Botao';
import { CampoDeNumero } from './CampoDeNumero';
import { Faixa } from './Faixa';
import { Secao } from './Secao';
import { Seletor } from './Seletor';
import { DentroDoPainel } from './tema';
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
  ...BONUS_DO_SERVIDOR.map((valor) => ({ valor, nome: valor === '0' ? 'Normal' : `+${valor}%` })),
  { valor: OUTRO, nome: 'Outro' },
];

/** O nome e a caixa dele. Mudam de linha juntos; no painel, a caixa vai para a direita. */
function Campo({ nome, children }: { nome: string; children: ReactNode }) {
  const noPainel = useContext(DentroDoPainel);
  return (
    <View style={[estilos.campo, noPainel && estilos.campoDoPainel]}>
      <Texto forte={!noPainel} style={noPainel && estilos.nomeNoPainel}>
        {nome}
      </Texto>
      {children}
    </View>
  );
}

interface Props {
  aba: AbaDeMissao;
  bonus: Bonus;
  executar: Executar;
}

function CamposDeBonus({ aba, bonus, executar }: Props) {
  const noPainel = useContext(DentroDoPainel);
  const [escolheuOutro, definirEscolheuOutro] = useState(false);
  const servidor = String(bonus.servidor);
  const usaOutro = escolheuOutro || !BONUS_DO_SERVIDOR.includes(servidor);
  const mudar = (mudanca: Partial<Bonus>) => executar({ tipo: 'mudarBonus', aba, mudanca });
  const campos = (
    <>
      <Campo nome="Manual base">
        <Seletor
          descricao="Manual de EXP de base"
          valor={String(bonus.manualBase)}
          opcoes={MANUAIS}
          aoEscolher={(valor) => mudar({ manualBase: Number(valor) })}
        />
      </Campo>
      <Campo nome="Manual classe">
        <Seletor
          descricao="Manual de EXP de classe"
          valor={String(bonus.manualClasse)}
          opcoes={MANUAIS}
          aoEscolher={(valor) => mudar({ manualClasse: Number(valor) })}
        />
      </Campo>
      <Campo nome={noPainel ? 'Servidor Freya' : 'Freya'}>
        <Seletor
          descricao="Bônus do servidor Freya"
          valor={usaOutro ? OUTRO : servidor}
          opcoes={OPCOES_DO_SERVIDOR}
          aoEscolher={(valor) => {
            definirEscolheuOutro(valor === OUTRO);
            if (valor !== OUTRO) mudar({ servidor: Number(valor) });
          }}
        />
        {usaOutro ? (
          <CampoDeNumero
            descricao="Bônus do servidor em porcentagem"
            valor={bonus.servidor}
            aoConfirmar={(valor) => mudar({ servidor: valor })}
            dica="%"
            digitos={String(BONUS_MAXIMO_DO_SERVIDOR).length}
          />
        ) : null}
      </Campo>
      <Botao
        titulo="Biscoiteira +5%"
        descricao="Kafra dos Biscoitos: +5% de EXP de classe"
        ligado={bonus.biscoiteira}
        aoPressionar={() => mudar({ biscoiteira: !bonus.biscoiteira })}
      />
    </>
  );
  return noPainel ? <View style={estilos.colunaDoPainel}>{campos}</View> : <Faixa>{campos}</Faixa>;
}

/** Diz, com o bloco fechado, o que está valendo. */
function descreverBonus(bonus: Bonus): string {
  const { base, classe } = percentuaisDeBonus(bonus);
  return base || classe ? `+${base}% base, +${classe}% classe` : 'nenhum';
}

/** Manual, servidor e biscoiteira da aba. No painel, abre e fecha pelo título. */
export function BonusDeExp({ aba, bonus, executar }: Props) {
  const [aberto, definirAberto] = useState(false);
  return (
    <Secao
      titulo="Bônus de EXP"
      nota={descreverBonus(bonus)}
      aberta={aberto}
      aoAlternar={() => definirAberto(!aberto)}
    >
      <CamposDeBonus key={aba} aba={aba} bonus={bonus} executar={executar} />
    </Secao>
  );
}

const estilos = StyleSheet.create({
  campo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  campoDoPainel: { gap: 12 },
  nomeNoPainel: { flex: 1 },
  colunaDoPainel: { gap: 8 },
});
