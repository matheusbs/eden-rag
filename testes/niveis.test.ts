import experiencia from '../src/dados/experiencia.json';
import { expParaSubir, preverNivel } from '../src/dominio/niveis';

const arcano = (nivel: number, progresso = 0) => ({ nivel, progresso, classe: 'Arcano' });

describe('tabela oficial', () => {
  it('cobre do nível 2 ao 200, sempre crescendo', () => {
    expect(experiencia.naoTranscendental).toHaveLength(98);
    expect(experiencia.transcendental).toHaveLength(98);
    expect(experiencia.nivel100OuMais).toHaveLength(101);
    for (const tabela of Object.values(experiencia)) {
      expect(tabela).toEqual([...tabela].sort((a, b) => a - b));
    }
  });

  it.each([
    [1, 'Arcano', 658],
    [1, 'Superaprendiz', 548],
    [98, 'Arcano', 1_258_714],
    [98, 'Kagerou', 1_252_761],
    [99, 'Arcano', 1_272_747],
    [165, 'Arcano', 154_926_760],
    [199, 'Arcano', 651_094_164],
    [200, 'Arcano', undefined],
  ])('do nível %i, %s precisa de %p', (nivel, classe, esperado) => {
    expect(expParaSubir(nivel, classe)).toBe(esperado);
  });
});

describe('preverNivel', () => {
  it('sem missões, mostra o que foi informado', () => {
    expect(preverNivel(arcano(165, 29), [])?.somada).toEqual({ nivel: 165, porcentagem: 29 });
  });

  it('sobe exatamente ao completar a EXP, e não antes', () => {
    expect(preverNivel(arcano(100), [1_354_201])?.somada).toEqual({ nivel: 100, porcentagem: 99 });
    expect(preverNivel(arcano(100), [1_354_202])?.somada).toEqual({ nivel: 101, porcentagem: 0 });
  });

  it('conta a EXP que já tinha no nível', () => {
    expect(preverNivel(arcano(100, 50), [677_101])?.somada).toEqual({ nivel: 101, porcentagem: 0 });
  });

  it('passa do 99 para o 100 trocando de tabela', () => {
    const ganho = 1_258_714 + 1_272_747;
    expect(preverNivel(arcano(98), [ganho])?.somada).toEqual({ nivel: 100, porcentagem: 0 });
  });

  it('várias missões pequenas dão o mesmo com ou sem o limite por entrega', () => {
    const previsao = preverNivel(arcano(100), Array(10).fill(300_000));
    expect(previsao?.somada.nivel).toBe(102);
    expect(previsao?.umNivelPorMissao).toEqual(previsao?.somada);
  });

  it('com o limite, uma missão enorme sobe um nível e perde o excesso', () => {
    const previsao = preverNivel(arcano(100), [10_000_000]);
    expect(previsao?.somada.nivel).toBe(106);
    expect(previsao?.umNivelPorMissao).toEqual({ nivel: 101, porcentagem: 99 });
  });

  it('para no fim da tabela', () => {
    expect(preverNivel(arcano(199), [1e12])?.somada).toEqual({ nivel: 200, porcentagem: 0 });
    expect(preverNivel(arcano(200), [1])).toBeNull();
    expect(preverNivel(arcano(250), [1])).toBeNull();
  });

  it('não calcula sem o nível', () => {
    expect(preverNivel(arcano(0), [1000])).toBeNull();
  });
});
