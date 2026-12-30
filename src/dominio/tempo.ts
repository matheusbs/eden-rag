import type { Instancia } from './tipos';

const MINUTO = 60_000;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;
/** O dia do jogo vira às 4h de Brasília, que são 7h em UTC. */
const VIRADA_EM_UTC = 7 * HORA;
/** O dia 0 (1/1/1970) foi uma quinta-feira; domingo = 0. */
const DIA_DA_SEMANA_DO_DIA_ZERO = 4;

const NOMES_DOS_DIAS = ['dom.', 'seg.', 'ter.', 'qua.', 'qui.', 'sex.', 'sáb.'];

/** Número do dia do jogo a que um horário pertence. */
export function diaDoJogo(horario: number): number {
  return Math.floor((horario - VIRADA_EM_UTC) / DIA);
}

export function inicioDoDia(dia: number): number {
  return dia * DIA + VIRADA_EM_UTC;
}

function proximoDiaEntre(diasDaSemana: number[], aPartirDe: number): number {
  let dia = aPartirDe;
  while (!diasDaSemana.includes((dia + DIA_DA_SEMANA_DO_DIA_ZERO) % 7)) dia++;
  return dia;
}

/** Horário em que a instância volta a ficar disponível; 0 se já está. */
export function calcularRetorno(
  { retorno }: Pick<Instancia, 'retorno'>,
  ultimoRegistro: number | undefined,
  agora: number,
): number {
  let volta: number;
  if (retorno.tipo === 'fimDeSemana') {
    const primeiroDiaPossivel = ultimoRegistro ? diaDoJogo(ultimoRegistro) + 1 : 0;
    volta = inicioDoDia(
      proximoDiaEntre(retorno.dias, Math.max(diaDoJogo(agora), primeiroDiaPossivel)),
    );
  } else if (!ultimoRegistro) {
    return 0;
  } else {
    const diaDoRegistro = diaDoJogo(ultimoRegistro);
    switch (retorno.tipo) {
      case 'diario':
        volta = inicioDoDia(diaDoRegistro + 1);
        break;
      case 'dias':
        volta = inicioDoDia(diaDoRegistro + retorno.quantidade);
        break;
      case 'horas':
        volta = ultimoRegistro + retorno.quantidade * HORA;
        break;
      case 'diaDaSemana':
        volta = inicioDoDia(proximoDiaEntre(retorno.dias, diaDoRegistro + 1));
        break;
    }
  }
  return volta > agora ? volta : 0;
}

const doisDigitos = (valor: number) => String(valor).padStart(2, '0');

/** "31/12, 04:00", no fuso do aparelho. */
export function formatarDataEHora(horario: number): string {
  const data = new Date(horario);
  return `${doisDigitos(data.getDate())}/${doisDigitos(data.getMonth() + 1)}, ${doisDigitos(data.getHours())}:${doisDigitos(data.getMinutes())}`;
}

/** "em 2h 15min" quando falta menos de um dia; senão "sáb. 02/01, 04:00". */
export function formatarRetorno(volta: number, agora: number): string {
  const minutos = Math.ceil((volta - agora) / MINUTO);
  if (minutos >= 24 * 60) {
    return `${NOMES_DOS_DIAS[new Date(volta).getDay()]} ${formatarDataEHora(volta)}`;
  }
  const partes = [];
  if (minutos >= 60) partes.push(`${Math.floor(minutos / 60)}h`);
  if (minutos % 60) partes.push(`${minutos % 60}min`);
  return `em ${partes.join(' ')}`;
}

export function descreverRetorno({ retorno }: Pick<Instancia, 'retorno'>): string {
  switch (retorno.tipo) {
    case 'diario':
      return 'Diário';
    case 'dias':
      return retorno.quantidade === 7 ? '1 semana' : `${retorno.quantidade} dias`;
    case 'horas':
      return retorno.quantidade === 1 ? '1 hora' : `${retorno.quantidade} horas`;
    case 'fimDeSemana':
      return 'Sábado e domingo';
    case 'diaDaSemana':
      return retorno.dias.includes(4) ? 'Quinta-feira' : 'Sexta-feira';
  }
}
