import { useState } from 'react';

import { Botao } from './Botao';

/** Apaga tudo de uma vez e não tem volta, então pede um segundo toque. */
export function BotaoDeResetar({ aoResetar }: { aoResetar: () => void }) {
  const [confirmando, definirConfirmando] = useState(false);
  if (!confirmando) {
    return <Botao titulo="Resetar tudo" aoPressionar={() => definirConfirmando(true)} />;
  }
  return (
    <>
      <Botao
        titulo="Cancelar"
        descricao="Cancelar o reset"
        aoPressionar={() => definirConfirmando(false)}
      />
      <Botao
        titulo="Apagar tudo, sem volta"
        descricao="Confirmar: apagar tudo de todas as abas, sem volta"
        destaque
        aoPressionar={aoResetar}
      />
    </>
  );
}
