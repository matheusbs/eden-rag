import { useState } from 'react';

import { Botao } from './Botao';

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
        titulo="Cancelar"
        descricao={`Cancelar: ${titulo}`}
        aoPressionar={() => definirConfirmando(false)}
      />
      <Botao
        titulo={confirmacao}
        descricao={`Confirmar: ${confirmacao}, sem volta`}
        destaque
        aoPressionar={aoConfirmar}
      />
    </>
  );
}
