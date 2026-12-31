import { salvarIdioma } from '../estado/armazenamento';
import { definirIdioma, idiomaAtual, IDIOMAS, t } from '../idioma/idioma';
import { Seletor } from './Seletor';

/** Vale para todos os personagens. No painel, só a sigla, para caber ao lado do título. */
export function SeletorDeIdioma({ curto = false }: { curto?: boolean }) {
  return (
    <Seletor
      descricao={t('Idioma')}
      valor={idiomaAtual()}
      opcoes={curto ? IDIOMAS.map(({ valor }) => ({ valor, nome: valor.toUpperCase() })) : IDIOMAS}
      aoEscolher={(idioma) => {
        definirIdioma(idioma);
        void salvarIdioma(idioma);
      }}
    />
  );
}
