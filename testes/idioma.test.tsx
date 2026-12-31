import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { readdirSync, readFileSync } from 'node:fs';

import App from '../App';
import { itensDaAba, LIGA, MISSOES_DE_ACESSO, ABAS } from '../src/dados/catalogo';
import { CLASSES } from '../src/dados/classes';
import { AGENTE_JOEL, ENTRADAS } from '../src/dados/entradas';
import { ehInstancia, montarSecoes, SEM_FILTROS } from '../src/dominio/listagem';
import { formatarDataEHora } from '../src/dominio/tempo';
import { contar, formatarNumero } from '../src/dominio/texto';
import {
  definirIdioma,
  idiomaDoAparelho,
  t,
  traduzirNome,
  type Idioma,
} from '../src/idioma/idioma';
import nomes from '../src/idioma/nomes.json';
import textos from '../src/idioma/textos.json';
import { carregarIdioma, salvarIdioma } from '../src/estado/armazenamento';
import { AGORA, criarEstado } from './apoio';

const CHAVE_DO_IDIOMA = 'quadro-do-eden:idioma';

afterEach(() => {
  definirIdioma('pt');
  jest.restoreAllMocks();
});

const marcas = (texto: string) => (texto.match(/\{\d\}/g) ?? []).sort().join();

describe('dicionários', () => {
  it('toda tradução existe nos dois idiomas e usa os mesmos valores', () => {
    for (const [portugues, traducoes] of [...Object.entries(textos), ...Object.entries(nomes)]) {
      expect(traducoes).toHaveLength(2);
      for (const traducao of traducoes) {
        expect(traducao.trim()).not.toBe('');
        expect(`${portugues}: ${marcas(traducao)}`).toBe(`${portugues}: ${marcas(portugues)}`);
      }
    }
  });

  it('todo texto passado para t() tem tradução', () => {
    const faltando: string[] = [];
    for (const pasta of ['src/componentes', 'src/dominio']) {
      for (const arquivo of readdirSync(pasta)) {
        const codigo = readFileSync(`${pasta}/${arquivo}`, 'utf8');
        for (const [, texto] of codigo.matchAll(/\bt\(\s*'((?:[^'\\]|\\.)*)'/g)) {
          if (!Object.hasOwn(textos, texto)) faltando.push(texto);
        }
      }
    }
    expect(faltando).toEqual([]);
  });

  it.each<Idioma>(['en', 'es'])('nenhum nome do jogo sobra em português: %s', (idioma) => {
    definirIdioma(idioma);
    const usados = new Set<string>([...MISSOES_DE_ACESSO, ...CLASSES.keys(), AGENTE_JOEL.onde]);
    for (const { nome } of LIGA) usados.add(nome);
    for (const { onde } of Object.values(ENTRADAS)) usados.add(onde);
    for (const { id } of ABAS) {
      for (const item of itensDaAba(id)) {
        const partes = ehInstancia(item)
          ? [item.nome, item.premio, item.modo, item.consumivel]
          : [
              item.nome,
              item.local,
              item.npc,
              item.detalhe,
              ...(item.objetivos ?? []),
              ...(item.recompensas ?? []),
              ...(item.recompensasPremium ?? []),
            ];
        for (const parte of [item.nomeDoGrupo, ...partes]) if (parte) usados.add(parte);
      }
    }
    // Letras e palavras que só o português tem.
    const portugues = /[ãõçêâ]|(?<!\p{L})(do|das|em|com|ou|um|uma|e|não|nível)(?![\p{L}_])/iu;
    expect([...usados].map(traduzirNome).filter((nome) => portugues.test(nome))).toEqual([]);
  });
});

describe('traduzirNome', () => {
  it.each([
    ['30 Pesadelo Sombrio', '30 Nightmare Terror', '30 Terror nocturno'],
    ['10 Pedra Pome (item)', '10 Lava (item)', '10 Lava (objeto)'],
    ['30 Munak + 40 Sohee', '30 Munak + 40 Sohee', '30 Munak + 40 Sohee'],
    [
      '5 Guarda de Rachel A e 5 Guarda de Rachel B',
      '5 Rachel Guard A and 5 Rachel Guard B',
      '5 Guardia de Rachel A y 5 Guardia de Rachel B',
    ],
    ['240 monstros em abyss_04', '240 monsters in abyss_04', '240 monstruos en abyss_04'],
    ['Rudus 4º piso', 'Rudus 4F', 'Rudus 4.º piso'],
    ['Nível 100', 'Level 100', 'Nivel 100'],
    ['Nível 30 a 99', 'Level 30 to 99', 'Nivel 30 a 99'],
    ['Ilusão da Lua · Nv. 100', 'Illusion of Moonlight · Lv. 100', 'Ilusión de la Luna · Nv. 100'],
    ['nome que não existe', 'nome que não existe', 'nome que não existe'],
    ['', '', ''],
  ])('%s', (portugues, ingles, espanhol) => {
    expect(traduzirNome(portugues)).toBe(portugues);
    definirIdioma('en');
    expect(traduzirNome(portugues)).toBe(ingles);
    definirIdioma('es');
    expect(traduzirNome(portugues)).toBe(espanhol);
  });
});

it('números, plurais e datas seguem o idioma', () => {
  expect([formatarNumero(1234567), contar(2, 'moeda', 'moedas')]).toEqual([
    '1.234.567',
    '2 moedas',
  ]);
  expect(formatarDataEHora(new Date(2026, 11, 31, 4).getTime())).toBe('31/12, 04:00');
  definirIdioma('en');
  expect([formatarNumero(1234567), contar(1, 'moeda', 'moedas')]).toEqual(['1,234,567', '1 coin']);
  expect(formatarDataEHora(new Date(2026, 11, 31, 4).getTime())).toBe('Dec 31, 04:00');
});

it('sem tradução, mostra em português', () => {
  definirIdioma('en');
  expect(t('texto novo {0}', 3)).toBe('texto novo 3');
});

it.each(['pesadelo sombrio', 'nightmare terror', 'terror nocturno'])(
  'a busca acha em qualquer idioma: %s',
  (busca) => {
    const secoes = montarSecoes(criarEstado(), { ...SEM_FILTROS, busca }, AGORA);
    expect(secoes.flatMap(({ data }) => data.map(({ id }) => id))).toContain(
      '100-filtro-dos-sonhos',
    );
  },
);

describe('escolha do idioma', () => {
  const comIdioma = (language: string | undefined) => {
    Object.defineProperty(globalThis, 'navigator', { value: { language }, configurable: true });
    return idiomaDoAparelho();
  };

  it('começa no idioma do aparelho e usa inglês para os outros', () => {
    expect(comIdioma('pt-PT')).toBe('pt');
    expect(comIdioma('es-MX')).toBe('es');
    expect(comIdioma('en-US')).toBe('en');
    expect(comIdioma('fr')).toBe('en');
  });

  it('troca a tela na hora, guarda a escolha e mantém as marcações', async () => {
    jest
      .spyOn(jest.requireActual('react-native'), 'useWindowDimensions')
      .mockReturnValue({ width: 1600, height: 900, scale: 1, fontScale: 1 });
    await AsyncStorage.clear();
    await AsyncStorage.setItem(CHAVE_DO_IDIOMA, 'pt');
    await render(<App />);
    await fireEvent.press(
      await screen.findByRole('checkbox', { name: 'Filtro dos Sonhos, nível 100' }),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Idioma: PT' }));
    await fireEvent.press(screen.getByRole('menuitem', { name: 'EN' }));

    expect(screen.getByText('30 Nightmare Terror')).toBeTruthy();
    expect(screen.getByText(/^1 of 117 quests done/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Language: EN' })).toBeTruthy();
    expect(await AsyncStorage.getItem(CHAVE_DO_IDIOMA)).toBe('en');
    await screen.unmount();
  });

  it('não deixa na tela a mensagem do idioma anterior', async () => {
    jest
      .spyOn(jest.requireActual('react-native'), 'useWindowDimensions')
      .mockReturnValue({ width: 1600, height: 900, scale: 1, fontScale: 1 });
    await AsyncStorage.setItem(CHAVE_DO_IDIOMA, 'pt');
    await render(<App />);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Não quero fazer: Filtro dos Sonhos' }),
    );
    expect(screen.getByText(/^Foi para/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Idioma: PT' }));
    await fireEvent.press(screen.getByRole('menuitem', { name: 'ES' }));
    expect(screen.queryByText(/^Foi para/)).toBeNull();
    expect(screen.getByText('Guardado en este dispositivo.')).toBeTruthy();
    await screen.unmount();
  });

  it('se a leitura do idioma falhar, usa o do aparelho', async () => {
    comIdioma('es-AR');
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('sem acesso'));
    await expect(carregarIdioma()).resolves.toBe('es');
  });

  it('se não der para guardar o idioma, não quebra', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('sem espaço'));
    await expect(salvarIdioma('en')).resolves.toBeUndefined();
  });

  it('ignora um idioma salvo que não existe', async () => {
    comIdioma('es-AR');
    await AsyncStorage.setItem(CHAVE_DO_IDIOMA, 'klingon');
    await render(<App />);
    expect(await screen.findByRole('tab', { name: 'Grupo Edén' })).toBeTruthy();
  });
});
