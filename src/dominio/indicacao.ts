import { itensDaAba } from '../dados/catalogo';
import { CLASSES } from '../dados/classes';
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
  const moedas = melhor.moedas ? ` (${contar(melhor.moedas, 'moeda', 'moedas')} na Liga)` : '';
  return `Sugestão: ${melhor.instancia.nome}${moedas}.`;
}

function sugerirMissao(missoes: Missao[], estado: Estado): string {
  const [melhor] = missoes
    .filter((m) => m.expBase > 0 && !estado.marcacoes[m.id] && acessoLiberado(m, estado))
    .sort((a, b) => b.expBase - a.expBase);
  if (!melhor) return '';
  return `Maior EXP pendente: ${melhor.nome} (${formatarNumero(melhor.expBase)} base).`;
}

/** Frase que diz o que o nível libera e por onde começar. */
export function indicarConteudo(estado: Estado, agora: number): string {
  const { nivel, classe } = estado.personagem;
  if (!nivel) {
    return 'Informe o nível e a classe no topo para ver só o que dá para fazer com o seu personagem.';
  }
  const itens = itensDaAba(estado.aba).filter(({ id }) => !estado.foraDaLista.includes(id));
  const { liberados, proximoNivel, abremNoProximo } = resumirLiberados(itens, nivel);
  const noNivel = itens.filter((item) => nivelPermite(item, nivel));
  const nomeDosItens = estado.aba === 'instancias' ? 'instâncias' : 'missões';

  const frases = [
    liberados
      ? `${liberados} de ${itens.length} ${nomeDosItens} no seu nível.`
      : `Nada liberado no nível ${nivel} ainda.`,
  ];
  if (proximoNivel) {
    const verbo = abremNoProximo > 1 ? 'abrem' : 'abre';
    frases.push(`No nível ${proximoNivel} ${verbo} ${liberados ? 'mais ' : ''}${abremNoProximo}.`);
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
        ? 'toque em “Já tenho acesso” na caverna se já fez'
        : 'toque em “Requer” se já fez';
    const verbo = semAcesso > 1 ? 'pedem uma missão' : 'pede uma missão';
    frases.push(`${semAcesso} ${verbo} de acesso: ${comoLiberar}.`);
  }
  const apoio = estado.aba === 'evento' ? CLASSES.get(classe) : undefined;
  if (apoio) {
    frases.push(
      `Armas de Apoio de ${classe}: ${apoio.armas.join(' ou ')}. Manopla Sombria de Apoio ${apoio.manopla}.`,
    );
  }
  return frases.filter(Boolean).join(' ');
}
