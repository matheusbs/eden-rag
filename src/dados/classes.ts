export interface ArmasDeApoio {
  armas: [string, string];
  manopla: string;
}

/** Linha de classe -> Armas de Apoio do Evento de Evolução. */
export const CLASSES = new Map<string, ArmasDeApoio>([
  ['Arcano', { armas: ['Báculo de Apoio Místico', 'Báculo de Apoio Mágico'], manopla: 'Arcano' }],
  [
    'Arcebispo',
    { armas: ['Cajado de Apoio Exorcista', 'Maça de Apoio Divino'], manopla: 'Divino' },
  ],
  [
    'Bioquímico',
    { armas: ['Clava de Apoio Químico', 'Espada de Apoio Botânico'], manopla: 'Químico' },
  ],
  [
    'Cavaleiro Rúnico',
    { armas: ['Espada de Apoio Crítico', 'Lança de Apoio Draconiano'], manopla: 'Rúnico' },
  ],
  [
    'Ceifador de Almas',
    { armas: ['Bastão de Apoio Ceifeiro', 'Bastão de Apoio Necromante'], manopla: 'Xamânico' },
  ],
  [
    'Feiticeiro',
    { armas: ['Livro de Apoio Mágico', 'Cetro de Apoio Elemental'], manopla: 'Mágico' },
  ],
  [
    'Guardião Real',
    { armas: ['Lança de Apoio Hoplita', 'Espada de Apoio Divino'], manopla: 'Real' },
  ],
  ['Insurgente', { armas: ['Revólver de Apoio', 'Gatling de Apoio'], manopla: 'Rebelde' }],
  [
    'Invocador (Doram)',
    {
      armas: ['Cauda de Gato de Apoio Florestal', 'Cauda de Gato de Apoio Animal'],
      manopla: 'Doram',
    },
  ],
  ['Kagerou', { armas: ['Huuma de Apoio Ninpou', 'Huuma de Apoio Togatana'], manopla: 'Ninja' }],
  [
    'Mecânico',
    { armas: ['Machado de Apoio Corporal', 'Maça de Apoio Mecânico'], manopla: 'Mecânico' },
  ],
  [
    'Mestre Estelar',
    { armas: ['Grimório de Apoio Lunar', 'Grimório de Apoio Solar'], manopla: 'Estelar' },
  ],
  [
    'Musa',
    { armas: ['Chicote de Apoio Temporal', 'Chicote de Apoio Musical'], manopla: 'Musical' },
  ],
  ['Oboro', { armas: ['Huuma de Apoio Ninpou', 'Huuma de Apoio Togatana'], manopla: 'Ninja' }],
  ['Renegado', { armas: ['Arco de Apoio Triplo', 'Adaga de Apoio Versátil'], manopla: 'Sinistro' }],
  [
    'Sentinela',
    { armas: ['Arco de Apoio de Elite', 'Arco de Apoio Certeiro'], manopla: 'Certeiro' },
  ],
  [
    'Shura',
    { armas: ['Soqueira de Apoio Espiritual', 'Punho de Apoio Corporal'], manopla: 'Corporal' },
  ],
  ['Sicário', { armas: ['Katar de Apoio Crítico', 'Katar de Apoio Corporal'], manopla: 'Mortal' }],
  ['Superaprendiz', { armas: ['Varinha de Apoio', 'Espadim de Apoio'], manopla: 'Aprendiz' }],
  [
    'Trovador',
    { armas: ['Violino de Apoio Temporal', 'Violino de Apoio Musical'], manopla: 'Musical' },
  ],
]);
