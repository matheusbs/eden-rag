import { idiomaAtual, t } from '../idioma/idioma';
/** Minúsculas e sem acentos, para buscar "exterminio" e achar "Extermínio". */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** 1234567 -> "1.234.567", ou "1,234,567" em inglês. Não usa Intl para dar o mesmo resultado em todas as plataformas. */
export function formatarNumero(valor: number): string {
  return String(valor).replace(/\B(?=(\d{3})+(?!\d))/g, idiomaAtual() === 'en' ? ',' : '.');
}

export function contar(quantidade: number, singular: string, plural: string): string {
  return `${formatarNumero(quantidade)} ${t(quantidade === 1 ? singular : plural)}`;
}
