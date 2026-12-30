export interface Entrada {
  /** Onde começa a missão de acesso ou, sem ela, onde fica a entrada. */
  onde: string;
  posicao: string;
}

/** Quem procurar antes da primeira missão da Agência. */
export const AGENTE_JOEL: Entrada = { onde: 'Joel', posicao: 'prontera 47, 228' };

/** Por grupo da aba Cavernas Ilusionais. */
export const ENTRADAS: Record<string, Entrada> = {
  'il-lua': { onde: 'Anciã Sanyul', posicao: 'payon 164, 229' },
  'il-gelo': { onde: 'Portal na Caverna de Gelo', posicao: 'ice_dun02 150, 11' },
  'il-vampiro': { onde: 'Grimm', posicao: 'gef_dun01 132, 223' },
  'il-mar': { onde: 'Gael', posicao: 'izlude 132, 49' },
  'il-ursinho': { onde: 'Jovem Doente', posicao: 'einbroch 149, 242' },
  'il-tartaruga': { onde: 'Soldado Elivar', posicao: 'alberta 211, 28' },
  'il-gemeas': { onde: 'Mirko', posicao: 'anthell02 177, 190' },
  'il-luanda': { onde: 'Totem', posicao: 'beach_dun2 244, 251' },
  'il-labirinto': { onde: 'Irene', posicao: 'prt_fild01 136, 370' },
};
