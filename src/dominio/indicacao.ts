import { itensDaAba } from '../dados/catalogo';
import { CLASSES } from '../dados/classes';
import { t, traduzirNome } from '../idioma/idioma';
import { cacadasPendentes } from './liga';
import { ehInstancia, estaDisponivel } from './listagem';
import { acessoLiberado, nivelPermite, resumirLiberados } from './requisitos';
import { contar, formatarNumero } from './texto';
import type { Estado, Instancia, Missao } from './tipos';

function sugerirInstancia(instancias: Instancia[], estado: Estado, agora: number): string {
  const comMoedas = instancias
    .filter((instancia) => acessoLiberado(instancia, estado))
    .map((instancia) => ({
      instancia,
      moedas: Math.max(
        0,
        ...cacadasPendentes(instancia.id, estado, agora).map(({ moedas }) => moedas),
      ),
    }))
    .sort((a, b) => b.moedas - a.moedas || b.instancia.nivel - a.instancia.nivel);
  const [melhor] = comMoedas;
  if (!melhor) return '';
  const moedas = melhor.moedas ? t(' ({0} na Liga)', contar(melhor.moedas, 'moeda', 'moedas')) : '';
  return t('Sugestão: {0}{1}.', traduzirNome(melhor.instancia.nome), moedas);
}

function sugerirMissao(missoes: Missao[], estado: Estado): string {
  const [melhor] = missoes
    .filter((m) => m.expBase > 0 && !estado.marcacoes[m.id] && acessoLiberado(m, estado))
    .sort((a, b) => b.expBase - a.expBase);
  if (!melhor) return '';
  return t(
    'Maior EXP pendente: {0} ({1} base).',
    traduzirNome(melhor.nome),
    formatarNumero(melhor.expBase),
  );
}

/** Frase que diz o que o nível libera e por onde começar. */
export function indicarConteudo(estado: Estado, agora: number): string {
  const { nivel, classe } = estado.personagem;
  if (!nivel) {
    return t(
      'Informe o nível e a classe no topo para ver só o que dá para fazer com o seu personagem.',
    );
  }
  const itens = itensDaAba(estado.aba).filter(({ id }) => !estado.foraDaLista.includes(id));
  const { liberados, proximoNivel, abremNoProximo } = resumirLiberados(itens, nivel);
  const noNivel = itens.filter((item) => nivelPermite(item, nivel));
  const nomeDosItens = estado.aba === 'instancias' ? t('instâncias') : t('missões');

  const frases = [
    liberados
      ? t('{0} de {1} {2} no seu nível.', liberados, itens.length, nomeDosItens)
      : t('Nada liberado no nível {0} ainda.', nivel),
  ];
  if (proximoNivel) {
    const frase = liberados
      ? abremNoProximo > 1
        ? 'No nível {0} abrem mais {1}.'
        : 'No nível {0} abre mais {1}.'
      : abremNoProximo > 1
        ? 'No nível {0} abrem {1}.'
        : 'No nível {0} abre {1}.';
    frases.push(t(frase, proximoNivel, abremNoProximo));
  }
  frases.push(
    estado.aba === 'instancias'
      ? sugerirInstancia(
          noNivel.filter(ehInstancia).filter((i) => estaDisponivel(i, estado, agora)),
          estado,
          agora,
        )
      : sugerirMissao(noNivel as Missao[], estado),
  );
  const semAcesso = noNivel.filter((item) => !acessoLiberado(item, estado)).length;
  if (semAcesso) {
    const comoLiberar =
      estado.aba === 'ilusao'
        ? t('toque em “Já tenho acesso” na caverna se já fez')
        : t('toque em “Requer” se já fez');
    const verbo = semAcesso > 1 ? t('pedem uma missão') : t('pede uma missão');
    frases.push(t('{0} {1} de acesso: {2}.', semAcesso, verbo, comoLiberar));
  }
  const apoio = estado.aba === 'evento' ? CLASSES.get(classe) : undefined;
  if (apoio) {
    frases.push(
      t(
        'Armas de Apoio de {0}: {1}. Manopla Sombria de Apoio {2}.',
        traduzirNome(classe),
        apoio.armas.map(traduzirNome).join(t(' ou ')),
        traduzirNome(apoio.manopla),
      ),
    );
  }
  return frases.filter(Boolean).join(' ');
}
