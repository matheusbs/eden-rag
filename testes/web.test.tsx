import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import { Platform, type GestureResponderEvent } from 'react-native';

import App from '../App';
import { aoTeclarEspaco, segurouShift } from '../src/componentes/teclado';
import { criarElenco, prepararParaSalvar } from '../src/dominio/elenco';
import type { Estado } from '../src/dominio/tipos';
import { CHAVE } from '../src/estado/armazenamento';
import { AGORA, criarEstado } from './apoio';

type Ouvinte = (evento: { key: string | null }) => void;
let ouvintes: Set<Ouvinte>;

beforeEach(async () => {
  jest.useFakeTimers({ now: AGORA });
  jest.replaceProperty(Platform, 'OS', 'web');
  jest
    .spyOn(jest.requireActual('react-native'), 'useWindowDimensions')
    .mockReturnValue({ width: 1600, height: 800, scale: 1, fontScale: 1 });
  ouvintes = new Set();
  // O ambiente dos testes é o do celular, que não tem os eventos do navegador.
  Object.assign(globalThis, { document: { documentElement: {} } });
  Object.assign(window, {
    addEventListener: (_: string, ouvinte: Ouvinte) => ouvintes.add(ouvinte),
    removeEventListener: (_: string, ouvinte: Ouvinte) => ouvintes.delete(ouvinte),
  });
  await AsyncStorage.clear();
  await AsyncStorage.setItem('quadro-do-eden:idioma', 'pt');
  jest.clearAllMocks();
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

const gravar = (mudancas: Partial<Estado>) =>
  AsyncStorage.setItem(
    CHAVE,
    JSON.stringify(prepararParaSalvar(criarElenco(criarEstado(mudancas)))),
  );
const avisar = (key: string) => act(async () => ouvintes.forEach((ouvinte) => ouvinte({ key })));

describe('duas abas do navegador', () => {
  it('mostra o que a outra salvou, sem gravar de volta', async () => {
    await render(<App />);
    await gravar({ marcacoes: { '100-filtro-dos-sonhos': 1 } });
    jest.mocked(AsyncStorage.setItem).mockClear();
    await avisar(CHAVE);
    expect(await screen.findByText(/^1 de 117 missões cumpridas/)).toBeTruthy();
    await act(async () => jest.advanceTimersByTime(60_000));
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  });

  it('ignora o que outro site do mesmo endereço salva', async () => {
    await render(<App />);
    await gravar({ marcacoes: { '100-filtro-dos-sonhos': 1 } });
    await avisar('outra-coisa');
    expect(screen.getByText(/^0 de 117 missões cumpridas/)).toBeTruthy();
  });

  it('para de ouvir ao fechar', async () => {
    const { unmount } = await render(<App />);
    expect(ouvintes.size).toBe(1);
    await unmount();
    expect(ouvintes.size).toBe(0);
  });
});

describe('teclado', () => {
  const teclar = (tecla: object, agir: jest.Mock) => {
    const preventDefault = jest.fn();
    const { onKeyDown } = aoTeclarEspaco(agir) as { onKeyDown: (evento: object) => void };
    onKeyDown({ key: ' ', repeat: false, shiftKey: false, preventDefault, ...tecla });
    return preventDefault;
  };

  it('espaço marca uma vez só, sem rolar a página', () => {
    const agir = jest.fn();
    expect(teclar({}, agir)).toHaveBeenCalled();
    expect(teclar({ repeat: true }, agir)).toHaveBeenCalled();
    expect(agir).toHaveBeenCalledTimes(1);
    teclar({ shiftKey: true }, agir);
    expect(agir).toHaveBeenLastCalledWith(true);
  });

  it('deixa as outras teclas em paz', () => {
    const agir = jest.fn();
    expect(teclar({ key: 'Tab' }, agir)).not.toHaveBeenCalled();
    expect(agir).not.toHaveBeenCalled();
  });

  it('no celular não muda nada', () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    expect(aoTeclarEspaco(jest.fn())).toEqual({});
  });

  it.each([
    ['clique com Shift', { nativeEvent: { shiftKey: true } }, true],
    ['toque no celular', { nativeEvent: {} }, false],
    ['Enter, que vem sem nativeEvent', { shiftKey: false }, false],
    ['Shift + Enter', { shiftKey: true }, true],
  ])('reconhece o Shift: %s', (_, evento, esperado) => {
    expect(segurouShift(evento as unknown as GestureResponderEvent)).toBe(esperado);
  });
});
