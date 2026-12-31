import { GRUPOS } from '../dados/catalogo';
import type { Estado } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { t } from '../idioma/idioma';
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
  const recolher = temAberto ? t('Recolher') : t('Expandir');
  const recolherTudo = temAberto ? t('Recolher tudo') : t('Expandir tudo');
  const marcarALista = marcarTudo?.todasMarcadas
    ? t('Desmarcar toda a lista')
    : t('Marcar toda a lista');
  const marcarCurto = marcarTudo?.todasMarcadas ? t('Desmarcar tudo') : t('Marcar tudo');
  // Na tela estreita os quatro cabem numa linha só com nomes curtos.
  const estilo = temPainel ? undefined : { flexGrow: 1, paddingHorizontal: 6 };
  return (
    <>
      {marcarTudo ? (
        <Botao
          titulo={temPainel ? marcarALista : marcarCurto}
          descricao={marcarALista}
          aoPressionar={marcarTudo.aoPressionar}
          style={estilo}
        />
      ) : null}
      <Botao
        titulo={temPainel ? recolherTudo : recolher}
        descricao={recolherTudo}
        desativado={buscando}
        aoPressionar={() => executar({ tipo: 'recolherTudo', recolher: temAberto })}
        style={estilo}
      />
      <Botao
        titulo={t('Desfazer')}
        desativado={!podeDesfazer}
        aoPressionar={() => executar({ tipo: 'desfazer' })}
        style={estilo}
      />
      <Botao
        titulo={temPainel ? t('Limpar aba') : t('Limpar')}
        descricao={t('Limpar aba')}
        desativado={!podeLimpar}
        aoPressionar={() => executar({ tipo: 'limparAba' })}
        style={estilo}
      />
    </>
  );
}
