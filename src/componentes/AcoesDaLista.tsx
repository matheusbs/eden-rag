import { GRUPOS } from '../dados/catalogo';
import type { Estado } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { Botao } from './Botao';

interface Props {
  estado: Estado;
  buscando: boolean;
  podeDesfazer: boolean;
  podeLimpar: boolean;
  executar: Executar;
}

/** O que age sobre a lista aberta, e não sobre o que aparece nela. */
export function AcoesDaLista({ estado, buscando, podeDesfazer, podeLimpar, executar }: Props) {
  const temAberto = GRUPOS[estado.aba].some(({ id }) => !estado.gruposRecolhidos.includes(id));
  return (
    <>
      <Botao
        titulo={temAberto ? 'Recolher tudo' : 'Expandir tudo'}
        desativado={buscando}
        aoPressionar={() => executar({ tipo: 'recolherTudo', recolher: temAberto })}
      />
      <Botao
        titulo="Desfazer"
        desativado={!podeDesfazer}
        aoPressionar={() => executar({ tipo: 'desfazer' })}
      />
      <Botao
        titulo="Limpar aba"
        desativado={!podeLimpar}
        aoPressionar={() => executar({ tipo: 'limparAba' })}
      />
    </>
  );
}
