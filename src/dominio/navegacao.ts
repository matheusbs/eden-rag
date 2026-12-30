/** De "yuno_fild03 40, 150" para o comando do jogo "/navi yuno_fild03 40/150". */
export function comandoDeNavegacao(posicao: string): string | null {
  const partes = /^(\S+)\s+(\d+),\s*(\d+)$/.exec(posicao.trim());
  if (!partes) return null;
  const [, mapa, x, y] = partes;
  return `/navi ${mapa} ${x}/${y}`;
}
