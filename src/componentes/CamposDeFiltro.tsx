import { MISSOES } from '../dados/catalogo';
import { NOMES_DAS_PLACAS } from '../dominio/liga';
import {
  contarFiltros,
  SEM_FILTROS,
  type FiltroDaLiga,
  type FiltroDeRetorno,
  type Filtros,
  type Ordem,
} from '../dominio/listagem';
import type { Aba, AbaDeMissao, Estado, FiltroDePersonagem } from '../dominio/tipos';
import type { Executar } from '../estado/useQuadro';
import { t, traduzirOpcoes } from '../idioma/idioma';
import { Botao } from './Botao';
import { Grade } from './Grade';
import { Seletor, type Opcao } from './Seletor';

const FAIXAS: Partial<Record<Aba, { valor: string; nome: string }[]>> = {
  eden: [
    { valor: '', nome: 'Todas as faixas' },
    { valor: '100', nome: 'Nv. 100 a 110' },
    { valor: '120', nome: 'Nv. 120 a 140' },
    { valor: '130', nome: 'Nv. 130 a 190' },
  ],
  ilusao: [
    { valor: '', nome: 'Todas as missões' },
    { valor: 'agencia', nome: 'Agência Ilusional' },
    { valor: 'caverna', nome: 'Da caverna' },
  ],
};
const ORDENS: Opcao<Ordem>[] = [
  { valor: 'padrao', nome: 'Ordem do wiki' },
  { valor: 'exp', nome: 'Maior EXP' },
  { valor: 'nome', nome: 'Nome' },
  { valor: 'local', nome: 'Local' },
  { valor: 'npc', nome: 'NPC' },
];
const RETORNOS: Opcao<FiltroDeRetorno>[] = [
  { valor: '', nome: 'Todos os retornos' },
  { valor: 'diario', nome: 'Diário' },
  { valor: 'dias', nome: '3 dias' },
  { valor: 'semanal', nome: 'Semanal' },
  { valor: 'horas', nome: 'Por hora' },
];
const FILTROS_DA_LIGA: Opcao<FiltroDaLiga>[] = [
  { valor: '', nome: 'Liga: tudo' },
  { valor: 'pendente', nome: 'Liga pendente hoje' },
  ...(Object.keys(NOMES_DAS_PLACAS) as (keyof typeof NOMES_DAS_PLACAS)[]).map((placa) => ({
    valor: placa,
    nome: NOMES_DAS_PLACAS[placa],
  })),
];
const FILTROS_DO_PERSONAGEM: Opcao<FiltroDePersonagem>[] = [
  { valor: 'tudo', nome: 'Todos os níveis' },
  { valor: 'nivel', nome: 'Do meu nível' },
  { valor: 'nivelComAcesso', nome: 'Do meu nível, com acesso' },
];
const LOCAIS = Object.fromEntries(
  Object.entries(MISSOES).map(([aba, missoes]) => {
    const locais = [...new Set(missoes.flatMap(({ local }) => (local ? [local] : [])))];
    return [
      aba,
      [
        { valor: '', nome: t('Todos os locais') },
        ...locais.map((local) => ({ valor: local, nome: local })),
      ],
    ];
  }),
) as Record<AbaDeMissao, Opcao<string>[]>;

interface Props {
  estado: Estado;
  filtros: Filtros;
  mudarFiltros: (mudanca: Partial<Filtros>) => void;
  executar: Executar;
}

/** O que escolhe quais linhas da aba aparecem, e em que ordem. */
export function CamposDeFiltro({ estado, filtros, mudarFiltros, executar }: Props) {
  const { aba, personagem } = estado;
  const faixas = FAIXAS[aba];
  const locais = aba === 'eden' || aba === 'limite' ? LOCAIS[aba] : undefined;
  const ehInstancias = aba === 'instancias';
  return (
    <Grade>
      {faixas && (
        <Seletor
          descricao={t('Faixa')}
          valor={filtros.faixa}
          opcoes={traduzirOpcoes(faixas)}
          aoEscolher={(faixa) => mudarFiltros({ faixa })}
        />
      )}
      {locais && (
        <Seletor
          descricao={t('Local')}
          valor={filtros.local}
          opcoes={traduzirOpcoes(locais)}
          aoEscolher={(local) => mudarFiltros({ local })}
        />
      )}
      {locais && (
        <Seletor
          descricao={t('Ordem')}
          valor={filtros.ordem}
          opcoes={traduzirOpcoes(ORDENS)}
          aoEscolher={(ordem) => mudarFiltros({ ordem })}
        />
      )}
      {ehInstancias && (
        <Seletor
          descricao={t('Retorno')}
          valor={filtros.retorno}
          opcoes={traduzirOpcoes(RETORNOS)}
          aoEscolher={(retorno) => mudarFiltros({ retorno })}
        />
      )}
      {ehInstancias && (
        <Seletor
          descricao={t('Liga dos Desbravadores')}
          valor={filtros.liga}
          opcoes={traduzirOpcoes(FILTROS_DA_LIGA)}
          aoEscolher={(liga) => mudarFiltros({ liga })}
        />
      )}
      {personagem.nivel > 0 && (
        <Seletor
          descricao={t('Filtrar pelo personagem')}
          valor={personagem.filtro}
          opcoes={traduzirOpcoes(FILTROS_DO_PERSONAGEM)}
          aoEscolher={(filtro) => executar({ tipo: 'mudarPersonagem', mudanca: { filtro } })}
        />
      )}
      {ehInstancias ? (
        <Botao
          titulo={t('Só disponíveis')}
          ligado={filtros.soDisponiveis}
          aoPressionar={() => mudarFiltros({ soDisponiveis: !filtros.soDisponiveis })}
        />
      ) : (
        <Botao
          titulo={t('Só pendentes')}
          ligado={filtros.soPendentes}
          aoPressionar={() => mudarFiltros({ soPendentes: !filtros.soPendentes })}
        />
      )}
      {aba === 'evento' && (
        <Botao
          titulo={t('Sino Premium')}
          descricao={t('Mostrar as recompensas do Sino de Apoio Premium')}
          ligado={estado.sinoPremium}
          aoPressionar={() => executar({ tipo: 'alternarSinoPremium' })}
        />
      )}
      <Botao
        titulo={t('Limpar filtros')}
        desativado={!filtros.busca && !contarFiltros(filtros)}
        aoPressionar={() => mudarFiltros(SEM_FILTROS)}
      />
    </Grade>
  );
}
