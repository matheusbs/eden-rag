import { useState } from 'react';

import { Botao } from './Botao';
import { t } from '../idioma/idioma';

interface Props {
  titulo: string;
  confirmacao: string;
  aoConfirmar: () => void;
}

/** Para o que não tem volta: só age no segundo toque. */
export function BotaoComConfirmacao({ titulo, confirmacao, aoConfirmar }: Props) {
  const [confirmando, definirConfirmando] = useState(false);
  if (!confirmando) {
    return <Botao titulo={titulo} aoPressionar={() => definirConfirmando(true)} />;
  }
  return (
    <>
      <Botao
        titulo={t('Cancelar')}
        descricao={t('Cancelar: {0}', titulo)}
        aoPressionar={() => definirConfirmando(false)}
      />
      <Botao
        titulo={confirmacao}
        descricao={t('Confirmar: {0}, sem volta', confirmacao)}
        perigo
        aoPressionar={aoConfirmar}
      />
    </>
  );
}
