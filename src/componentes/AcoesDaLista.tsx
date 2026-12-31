import { GRUPOS } from '../dados/catalogo';
import type { Estado } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { Botao } from './Botao';
import { useTemPainel } from './tema';

interface Props {
  estado: Estado;
  buscando: boolean;
  podeDesfazer: boolean;
  podeLimpar: boolean;
  /** Ausente onde não há o que marcar. */
  marcarTudo?: { todasMarcadas: boolean; aoPressionar: () => void };
  executar: Executar;
}

/** O que age sobre a lista aberta, e não sobre o que aparece nela. */
export function AcoesDaLista({
  estado,
  buscando,
  podeDesfazer,
  podeLimpar,
  marcarTudo,
  executar,
}: Props) {
  const temPainel = useTemPainel();
  const temAberto = GRUPOS[estado.aba].some(({ id }) => !estado.gruposRecolhidos.includes(id));
  const recolher = temAberto ? 'Recolher' : 'Expandir';
  const marcar = marcarTudo?.todasMarcadas ? 'Desmarcar' : 'Marcar';
  // Na tela estreita os quatro cabem numa linha só com nomes curtos.
  const estilo = temPainel ? undefined : { flexGrow: 1, paddingHorizontal: 6 };
  return (
    <>
      {marcarTudo ? (
        <Botao
          titulo={temPainel ? `${marcar} toda a lista` : `${marcar} tudo`}
          descricao={`${marcar} toda a lista`}
          aoPressionar={marcarTudo.aoPressionar}
          style={estilo}
        />
      ) : null}
      <Botao
        titulo={temPainel ? `${recolher} tudo` : recolher}
        descricao={`${recolher} tudo`}
        desativado={buscando}
        aoPressionar={() => executar({ tipo: 'recolherTudo', recolher: temAberto })}
        style={estilo}
      />
      <Botao
        titulo="Desfazer"
        desativado={!podeDesfazer}
        aoPressionar={() => executar({ tipo: 'desfazer' })}
        style={estilo}
      />
      <Botao
        titulo={temPainel ? 'Limpar aba' : 'Limpar'}
        descricao="Limpar aba"
        desativado={!podeLimpar}
        aoPressionar={() => executar({ tipo: 'limparAba' })}
        style={estilo}
      />
    </>
  );
}
