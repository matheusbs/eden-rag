import AsyncStorage from '@react-native-async-storage/async-storage';
import { setStringAsync } from 'expo-clipboard';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import App from '../App';
import { CHAVE, CHAVE_ANTIGA } from '../src/estado/armazenamento';
import { AGORA, criarEstado, horario } from './apoio';

function usarLargura(width: number) {
  jest
    .spyOn(jest.requireActual('react-native'), 'useWindowDimensions')
    .mockReturnValue({ width, height: 800, scale: 1, fontScale: 1 });
}

beforeEach(async () => {
  jest.useFakeTimers({ now: AGORA });
  await AsyncStorage.clear();
  await AsyncStorage.setItem('quadro-do-eden:idioma', 'pt');
  jest.clearAllMocks();
  usarLargura(1600);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

async function abrir() {
  await render(<App />);
  await screen.findByText('Rag Quests Track');
}

const avancar = (tempo: number) => act(async () => jest.advanceTimersByTime(tempo));
const tocar = (papel: 'checkbox' | 'button' | 'tab', nome: string | RegExp) =>
  fireEvent.press(screen.getByRole(papel, { name: nome }));
async function escolher(caixa: RegExp, nome: string) {
  await tocar('button', caixa);
  await fireEvent.press(screen.getByRole('menuitem', { name: nome }));
}
async function escolherPersonagem(nome: string) {
  await tocar('button', /^Personagem: /);
  await fireEvent.press(screen.getByRole('menuitem', { name: nome }));
}
/** O que foi gravado do personagem ativo. */
const salvo = async () => {
  const { ativo, personagens } = JSON.parse((await AsyncStorage.getItem(CHAVE)) ?? 'null');
  return personagens.find(({ id }: { id: string }) => id === ativo).estado;
};

it('marca uma missão, soma a EXP e salva no aparelho', async () => {
  await abrir();
  await tocar('checkbox', 'Filtro dos Sonhos, nível 100');
  expect(screen.getByText(/^1 de 117 missões cumpridas/)).toBeTruthy();
  await avancar(500);
  expect((await salvo()).marcacoes).toEqual({ '100-filtro-dos-sonhos': 1 });
});

it('abre com o que estava salvo antes de existirem vários personagens', async () => {
  const estado = criarEstado({ marcacoes: { '100-filtro-dos-sonhos': 1 } });
  await AsyncStorage.setItem(CHAVE_ANTIGA, JSON.stringify(estado));
  await abrir();
  expect(screen.getByText(/^1 de 117 missões cumpridas/)).toBeTruthy();
});

it('abre normalmente com dados corrompidos', async () => {
  await AsyncStorage.setItem(CHAVE, '{"marcacoes":');
  await abrir();
  expect(screen.getByText(/^0 de 117 missões cumpridas/)).toBeTruthy();
});

it('se a leitura falhar, avisa e não grava por cima do que existe', async () => {
  jest
    .spyOn(AsyncStorage, 'getItem')
    .mockResolvedValueOnce('pt')
    .mockRejectedValueOnce(new Error('sem acesso'));
  await abrir();
  expect(screen.getByText('Não consegui salvar neste aparelho.')).toBeTruthy();
  await tocar('checkbox', 'Filtro dos Sonhos, nível 100');
  await avancar(500);
  expect(AsyncStorage.setItem).not.toHaveBeenCalled();
});

it('avisa quando não consegue salvar', async () => {
  jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('sem espaço'));
  await abrir();
  await tocar('checkbox', 'Filtro dos Sonhos, nível 100');
  await avancar(500);
  await waitFor(() => expect(screen.getByText('Não consegui salvar neste aparelho.')).toBeTruthy());
});

it('tenta salvar de novo sozinho depois de uma falha', async () => {
  jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('sem espaço'));
  await abrir();
  await tocar('checkbox', 'Filtro dos Sonhos, nível 100');
  await avancar(500);
  expect(screen.getByText('Não consegui salvar neste aparelho.')).toBeTruthy();
  await avancar(30_000);
  expect((await salvo()).marcacoes).toEqual({ '100-filtro-dos-sonhos': 1 });
  expect(screen.queryByText('Não consegui salvar neste aparelho.')).toBeNull();
});

it('salva na hora ao sair do app, sem esperar', async () => {
  const ouvir = jest.spyOn(AppState, 'addEventListener');
  await abrir();
  await tocar('checkbox', 'Filtro dos Sonhos, nível 100');
  expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  const mudarSituacao = ouvir.mock.calls.at(-1)?.[1] as (situacao: AppStateStatus) => void;
  await act(async () => mudarSituacao('background'));
  expect((await salvo()).marcacoes).toEqual({ '100-filtro-dos-sonhos': 1 });
});

it('zera as diárias às 4h com o app aberto', async () => {
  await abrir();
  await tocar('checkbox', 'Filtro dos Sonhos, nível 100');
  jest.setSystemTime(horario('2026-12-31T04:00'));
  await avancar(30_000);
  expect(screen.getByText(/^0 de 117 missões cumpridas/)).toBeTruthy();
  expect(screen.getByText('Novo dia: diárias zeradas às 4h.')).toBeTruthy();
});

it('segurar uma linha marca tudo desde a última tocada', async () => {
  await abrir();
  await tocar('checkbox', 'Filtro dos Sonhos, nível 100');
  await fireEvent(screen.getByRole('checkbox', { name: 'Pobre Palhaço, nível 100' }), 'longPress');
  expect(screen.getByText(/^4 de 117 missões cumpridas/)).toBeTruthy();
});

it('informar o nível filtra a lista e mostra o que está liberado', async () => {
  await abrir();
  const nivel = screen.getByLabelText('Nível de base');
  await fireEvent.changeText(nivel, '16x5');
  await avancar(600);
  expect(screen.getByText(/105 na lista$/)).toBeTruthy();
  await tocar('button', 'Subir um nível');
  await fireEvent(nivel, 'blur');
  expect(screen.getByLabelText('Nível de base').props.value).toBe('166');
});

it('tira uma missão da lista e adiciona de volta', async () => {
  await abrir();
  await tocar('button', 'Não quero fazer: Filtro dos Sonhos');
  expect(screen.getByText(/116 na lista$/)).toBeTruthy();
  expect(screen.getByText(/Não quero fazer \(1\)/)).toBeTruthy();
  // Continua mostrando os monstros, mas não dá para marcar.
  expect(screen.getByText('30 Pesadelo Sombrio')).toBeTruthy();
  expect(screen.queryByRole('checkbox', { name: 'Filtro dos Sonhos, nível 100' })).toBeNull();
  await tocar('button', 'Adicionar de volta: Filtro dos Sonhos');
  expect(screen.getByText(/117 na lista$/)).toBeTruthy();
});

it('"Não quero fazer" recolhe por grupo e devolve tudo de uma vez', async () => {
  await abrir();
  await tocar('button', 'Não quero fazer: Filtro dos Sonhos');
  await tocar('button', 'Não quero fazer: Dragões de Fogo');
  await tocar('button', 'Nível 100, 2 missões');
  expect(screen.queryByText('30 Pesadelo Sombrio')).toBeNull();
  await tocar('button', 'Nível 100, 2 missões');
  expect(screen.getByText('30 Pesadelo Sombrio')).toBeTruthy();
  await tocar('button', 'Adicionar todas');
  expect(screen.getByText(/117 na lista$/)).toBeTruthy();
  expect(screen.queryByText(/Não quero fazer \(/)).toBeNull();
});

it('fora da lista, a instância mostra a caçada da Liga, mas não registra', async () => {
  await abrir();
  await tocar('tab', 'Instâncias');
  await tocar('button', 'Não quero fazer: Vila dos Porings');
  expect(screen.getByText(/^Liga C · 1 Rei Poring/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Registrar Vila dos Porings' })).toBeNull();
});

it('fecha a caixa de seleção sem escolher nada', async () => {
  await abrir();
  await tocar('button', /^Ordem: /);
  expect(screen.getByRole('menuitem', { name: 'Maior EXP' })).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Fechar'));
  expect(screen.queryByRole('menuitem', { name: 'Maior EXP' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Ordem: Ordem do wiki' })).toBeTruthy();
});

it('registra uma instância e mostra quando ela volta', async () => {
  await abrir();
  await tocar('tab', 'Instâncias');
  await fireEvent.changeText(screen.getByLabelText('Ganho por vez em Vila dos Porings'), '25');
  await tocar('button', 'Registrar Vila dos Porings');
  expect(screen.getByText('Volta em 13h')).toBeTruthy();
  expect(screen.getByText(/1 vez · total 25/)).toBeTruthy();
  expect(screen.getByText('Vila dos Porings registrada, +5 moedas da Liga.')).toBeTruthy();
  await tocar('button', 'Apagar registro: Vila dos Porings');
  expect(screen.queryByText('Volta em 13h')).toBeNull();
});

it('buscar mostra só o que combina e avisa quando não acha', async () => {
  await abrir();
  await fireEvent.changeText(screen.getByLabelText('Buscar'), 'venatu');
  expect(await screen.findByText(/2 na lista$/)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Buscar'), 'nada disso');
  expect(await screen.findByText('Nada encontrado com esses filtros.')).toBeTruthy();
});

it('2× dobra a EXP, e o manual e a biscoiteira se somam', async () => {
  await abrir();
  await tocar('button', 'EXP em dobro pelo Modo História: Filtro dos Sonhos');
  await tocar('button', /^Bônus de EXP/);
  await tocar('button', /^Manual de EXP de base/);
  await fireEvent.press(screen.getByRole('menuitem', { name: '+100%' }));
  await tocar('button', 'Kafra dos Biscoitos: +5% de EXP de classe');
  expect(screen.getByText('EXP base (+100%)')).toBeTruthy();
  expect(screen.getByText('EXP classe (+5%)')).toBeTruthy();
  expect(screen.getAllByText('640.000').length).toBeGreaterThan(0);
  expect(screen.getByText(/classe 336\.000/)).toBeTruthy();
});

it('aceita um bônus de servidor fora das opções prontas', async () => {
  await abrir();
  await tocar('button', /^Bônus de EXP/);
  await tocar('button', /^Bônus do servidor Freya/);
  await fireEvent.press(screen.getByRole('menuitem', { name: 'Outro' }));
  await fireEvent.changeText(screen.getByLabelText('Bônus do servidor em porcentagem'), '25');
  await avancar(600);
  expect(screen.getByText('EXP base (+25%)')).toBeTruthy();
});

it('marcar o grupo recolhe, e limpar pode ser desfeito', async () => {
  await abrir();
  await tocar('checkbox', 'Marcar Nível 100');
  expect(screen.getByText(/^20 de 117 missões cumpridas/)).toBeTruthy();
  expect(screen.queryByRole('checkbox', { name: 'Filtro dos Sonhos, nível 100' })).toBeNull();
  await tocar('button', 'Limpar aba');
  expect(screen.getByText(/^0 de 117 missões cumpridas/)).toBeTruthy();
  await tocar('button', 'Desfazer');
  expect(screen.getByText(/^20 de 117 missões cumpridas/)).toBeTruthy();
});

it('os filtros de uma aba não passam para a outra', async () => {
  await abrir();
  await escolher(/^Faixa: /, 'Nv. 130 a 190');
  await tocar('button', 'Só pendentes');
  expect(await screen.findByText(/33 na lista$/)).toBeTruthy();
  await tocar('tab', 'Além do Limite');
  await tocar('tab', 'Grupo do Éden');
  expect(await screen.findByText(/117 na lista$/)).toBeTruthy();
});

it('no evento, mostra as recompensas e as do Sino Premium só quando pedidas', async () => {
  await abrir();
  await tocar('tab', 'Evento de Evolução');
  await fireEvent.changeText(screen.getByLabelText('Buscar'), 'ametista');
  expect(screen.queryByText(/Fragmento de Ametista/)).toBeNull();
  await tocar('button', 'Mostrar as recompensas do Sino de Apoio Premium');
  expect(await screen.findByText(/660 Fragmento de Ametista/)).toBeTruthy();
});

it('marca acessos no painel do topo', async () => {
  await abrir();
  await tocar('button', /^Missões de acesso feitas: 0/);
  await tocar('button', 'Terra Gloria');
  expect(screen.getByRole('button', { name: /^Missões de acesso feitas: 1/ })).toBeTruthy();
});

it('liga a caçada e soma trocas de itens da instância', async () => {
  await abrir();
  await tocar('tab', 'Instâncias');
  await fireEvent.changeText(screen.getByLabelText('Buscar'), 'peça intacta');
  await tocar('button', /^Liga B · 1 T_W_O/);
  await tocar('button', 'Ao registrar uma instância, marcar também a missão da Liga');
  await fireEvent.press(await screen.findByText(/Trocar itens por moedas \(2\)/));
  await tocar('button', 'Peça Intacta · 1 moeda');
  expect(screen.getByText(/Hoje: 1 de 50 missões, 8 moedas/)).toBeTruthy();
});

it('tocar no mapa copia o /navi sem marcar a missão', async () => {
  await abrir();
  const [mapa] = screen.getAllByRole('button', { name: 'Copiar /navi yuno_fild03 40/150' });
  await fireEvent.press(mapa);
  expect(setStringAsync).toHaveBeenCalledWith('/navi yuno_fild03 40/150');
  expect(screen.getByText('✓ /navi copiado')).toBeTruthy();
  expect(screen.getByText(/^0 de 117 missões cumpridas/)).toBeTruthy();
  await avancar(2000);
  expect(screen.queryByText('✓ /navi copiado')).toBeNull();
});

it('avisa quando o navegador não deixa copiar', async () => {
  jest.mocked(setStringAsync).mockRejectedValueOnce(new Error('sem permissão'));
  await abrir();
  await fireEvent.press(screen.getAllByRole('button', { name: /^Copiar \/navi/ })[0]);
  expect(screen.getByText('Não consegui copiar')).toBeTruthy();
});

it('tira um grupo inteiro, mesmo com itens filtrados, e adiciona de volta', async () => {
  await abrir();
  await fireEvent.changeText(screen.getByLabelText('Buscar'), 'Filtro dos Sonhos');
  expect(await screen.findByText(/1 na lista$/)).toBeTruthy();
  await tocar('button', 'Não quero fazer o grupo inteiro: Nível 100');
  await fireEvent.changeText(screen.getByLabelText('Buscar'), '');
  expect(await screen.findByText(/97 na lista$/)).toBeTruthy();
  expect(screen.queryByRole('checkbox', { name: 'Marcar Nível 100' })).toBeNull();
  expect(screen.getByText(/Não quero fazer \(20\)/)).toBeTruthy();
  await tocar('button', 'Adicionar o grupo de volta: Nível 100');
  expect(await screen.findByText(/117 na lista$/)).toBeTruthy();
});

it('tirar o grupo pode ser desfeito de uma vez', async () => {
  await abrir();
  await tocar('button', 'Não quero fazer o grupo inteiro: Nível 100');
  expect(screen.getByText('20 foram para “Não quero fazer”, no fim da lista.')).toBeTruthy();
  await tocar('button', 'Desfazer');
  expect(screen.getByText(/117 na lista$/)).toBeTruthy();
});

it('mostra em que nível a pessoa fica com as missões marcadas', async () => {
  await abrir();
  expect(screen.getByText(/^Informe seu nível no topo/)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Nível de base'), '100');
  await avancar(600);
  await tocar('checkbox', 'Marcar Nível 100');
  // 3.730.000 de EXP: 1.354.202 (101) + 1.440.870 (102) + 934.928 de 1.533.085.
  expect(screen.getByText('nível 102 (60%)')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Porcentagem de EXP no nível atual'), '90');
  await avancar(600);
  expect(screen.getByText('nível 103 (38%)')).toBeTruthy();
});

it('o bônus e o nível final valem para todas as abas', async () => {
  await abrir();
  await fireEvent.changeText(screen.getByLabelText('Nível de base'), '180');
  await avancar(600);
  await tocar('button', /^Bônus de EXP/);
  await tocar('button', /^Bônus do servidor Freya/);
  await fireEvent.press(screen.getByRole('menuitem', { name: '+300%' }));
  await fireEvent.changeText(screen.getByLabelText('Buscar'), 'profundezas da mina');
  await tocar('checkbox', 'Profundezas da Mina, nível 180');
  // 372.046.344 de EXP.
  expect(screen.getByText('nível 181 (0%)')).toBeTruthy();
  await tocar('tab', /^Cavernas Ilusionais/);
  expect(screen.getByText('EXP base (+300%)')).toBeTruthy();
  expect(screen.getByText('nível 181 (0%)')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Buscar'), 'agência: ilusão do mar');
  await tocar('checkbox', 'Agência: Ilusão do Mar, nível 180');
  // Mais 260.000.000.
  expect(screen.getByText('nível 181 (68%)')).toBeTruthy();
  expect(screen.getByText('632.046.344 de EXP base em 2 listas')).toBeTruthy();
  await tocar('tab', /^Instâncias/);
  expect(screen.getByText('nível 181 (68%)')).toBeTruthy();
});

it('resetar tudo pede confirmação, limpa os campos e salva o quadro vazio', async () => {
  await abrir();
  await fireEvent.changeText(screen.getByLabelText('Nível de base'), '165');
  await avancar(600);
  await tocar('checkbox', 'Filtro dos Sonhos, nível 100');
  await avancar(500);
  await fireEvent.changeText(screen.getByLabelText('Buscar'), 'filtro');

  await tocar('button', 'Resetar tudo');
  expect(screen.getByText(/^1 de 117 missões/)).toBeTruthy();
  await tocar('button', 'Cancelar: Resetar tudo');
  expect(screen.getByText(/^1 de 117 missões/)).toBeTruthy();

  await tocar('button', 'Resetar tudo');
  await tocar('button', 'Confirmar: Apagar tudo de Personagem 1, sem volta');
  expect(await screen.findByText('0 de 117 missões cumpridas · 117 na lista')).toBeTruthy();
  expect(screen.getByLabelText('Nível de base').props.value).toBe('');
  expect(screen.getByLabelText('Buscar').props.value).toBe('');
  await avancar(500);
  expect(await salvo()).toMatchObject({ marcacoes: {}, personagem: { nivel: 0 } });
});

it('troca de personagem sem perder o que cada um tinha, nem ao reabrir', async () => {
  await abrir();
  await fireEvent.changeText(screen.getByLabelText('Nível de base'), '165');
  await avancar(600);
  await tocar('checkbox', 'Filtro dos Sonhos, nível 100');
  await tocar('button', 'Editar o personagem');
  await fireEvent.changeText(screen.getByLabelText('Nome do personagem'), 'Matador');

  await tocar('button', 'Criar outro personagem');
  expect(screen.getByLabelText('Nível de base').props.value).toBe('');
  expect(screen.getByText(/^0 de 117 missões/)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Nível de base'), '120');
  await avancar(600);

  await escolherPersonagem('Matador · 165');
  expect(screen.getByLabelText('Nível de base').props.value).toBe('165');
  expect(screen.getByText(/^1 de 117 missões/)).toBeTruthy();
  await avancar(500);

  await screen.unmount();
  await abrir();
  expect(screen.getByRole('button', { name: 'Personagem: Matador · 165' })).toBeTruthy();
  expect(screen.getByText(/^1 de 117 missões/)).toBeTruthy();
  await escolherPersonagem('Personagem 2 · 120');
  expect(screen.getByLabelText('Nível de base').props.value).toBe('120');
});

it('excluir um personagem pede confirmação e mantém os outros', async () => {
  await abrir();
  await tocar('checkbox', 'Filtro dos Sonhos, nível 100');
  await tocar('button', 'Criar outro personagem');
  await tocar('button', 'Excluir este personagem');
  expect(screen.getByText('Excluir Personagem 2?')).toBeTruthy();
  await tocar('button', 'Cancelar');
  expect(screen.getByRole('button', { name: 'Personagem: Personagem 2' })).toBeTruthy();
  await tocar('button', 'Excluir este personagem');
  await tocar('button', 'Excluir personagem');
  await tocar('button', 'Personagem: Personagem 1');
  expect(screen.getAllByRole('menuitem')).toHaveLength(1);
  expect(screen.getByText(/^1 de 117 missões/)).toBeTruthy();
});

it('nas cavernas ilusionais, mostra a entrada até liberar o acesso e filtra a Agência', async () => {
  await abrir();
  await tocar('tab', 'Cavernas Ilusionais');
  expect(screen.getByText('Missão de acesso: Anciã Sanyul')).toBeTruthy();
  await tocar('button', 'Já tenho acesso: Ilusão da Lua · Nv. 100');
  expect(screen.queryByText('Missão de acesso: Anciã Sanyul')).toBeNull();
  await escolher(/^Faixa: /, 'Agência Ilusional');
  expect(await screen.findByText(/9 na lista$/)).toBeTruthy();
  await tocar('button', 'Marcar toda a lista');
  expect(screen.getByText('214.500.000')).toBeTruthy();
});

describe('no computador, com o painel lateral', () => {
  it('separa os blocos e deixa as ações junto da lista', async () => {
    await abrir();
    expect(screen.getByText('Personagem')).toBeTruthy();
    expect(screen.getByText('Progresso')).toBeTruthy();
    await tocar('button', 'Marcar toda a lista');
    expect(screen.getByText(/^117 de 117 missões cumpridas/)).toBeTruthy();
    await tocar('button', 'Desfazer');
    expect(screen.getByText(/^0 de 117 missões cumpridas/)).toBeTruthy();
  });

  it('o bônus abre pelo título e mostra o que está valendo', async () => {
    await abrir();
    expect(screen.queryByText('Manual base')).toBeNull();
    await tocar('button', 'Bônus de EXP: nenhum');
    await tocar('button', 'Kafra dos Biscoitos: +5% de EXP de classe');
    expect(screen.getByText('+0% base, +5% classe')).toBeTruthy();
  });

  it('limpar filtros volta a mostrar tudo', async () => {
    await abrir();
    await fireEvent.changeText(screen.getByLabelText('Buscar'), 'venatu');
    expect(await screen.findByText(/2 na lista$/)).toBeTruthy();
    await tocar('button', 'Limpar filtros');
    expect(await screen.findByText(/117 na lista$/)).toBeTruthy();
  });
});

describe('no celular', () => {
  beforeEach(() => usarLargura(390));

  async function abrirNoCelular() {
    await render(<App />);
    await screen.findByRole('tab', { name: 'Grupo do Éden' });
  }

  it('começa só com o essencial e abre os detalhes do progresso', async () => {
    await abrirNoCelular();
    await tocar('checkbox', 'Filtro dos Sonhos, nível 100');
    expect(screen.getByText('1 de 117')).toBeTruthy();
    expect(screen.queryByText('EXP classe')).toBeNull();
    expect(screen.queryByRole('button', { name: /^Linha da classe/ })).toBeNull();
    await tocar('button', 'Progresso: 1 de 117 missões cumpridas');
    expect(screen.getByText('EXP classe')).toBeTruthy();
  });

  it('os filtros abrem embaixo, e o botão diz quantos estão valendo', async () => {
    await abrirNoCelular();
    await tocar('button', 'Filtros');
    await tocar('button', 'Só pendentes');
    await tocar('button', 'Pronto');
    expect(screen.queryByRole('button', { name: 'Só pendentes' })).toBeNull();
    await tocar('button', 'Filtros (1)');
    await tocar('button', 'Limpar filtros');
    await fireEvent.press(screen.getByLabelText('Fechar Filtros'));
    expect(screen.getByRole('button', { name: 'Filtros' })).toBeTruthy();
  });

  it('o botão de bônus mostra o que está valendo', async () => {
    await abrirNoCelular();
    await tocar('button', 'Bônus');
    await tocar('button', 'Kafra dos Biscoitos: +5% de EXP de classe');
    await tocar('button', 'Pronto');
    expect(screen.getByRole('button', { name: 'Bônus +5%' })).toBeTruthy();
  });

  it('nas instâncias, o bônus dá lugar à Liga', async () => {
    await abrirNoCelular();
    await tocar('tab', 'Instâncias');
    await tocar('button', 'Liga');
    expect(screen.getByText(/^Hoje: 0 de 50 missões/)).toBeTruthy();
  });

  it('avisa o que aconteceu, some sozinho e repete na ação seguinte', async () => {
    const aviso = 'Foi para “Não quero fazer”, no fim da lista.';
    await abrirNoCelular();
    await tocar('button', 'Não quero fazer: Filtro dos Sonhos');
    expect(screen.getByText(aviso)).toBeTruthy();
    await avancar(4000);
    expect(screen.queryByText(aviso)).toBeNull();
    await tocar('button', 'Não quero fazer: Dragões de Fogo');
    expect(screen.getByText(aviso)).toBeTruthy();
    await tocar('checkbox', 'Pobre Palhaço, nível 100');
    expect(screen.queryByText(aviso)).toBeNull();
  });

  it('classe, novo personagem e reset ficam no botão de editar', async () => {
    await abrirNoCelular();
    await tocar('checkbox', 'Filtro dos Sonhos, nível 100');
    await tocar('button', 'Editar o personagem');
    expect(screen.getByRole('button', { name: /^Linha da classe/ })).toBeTruthy();
    await tocar('button', 'Resetar tudo');
    await tocar('button', 'Confirmar: Apagar tudo de Personagem 1, sem volta');
    expect(await screen.findByText('0 de 117')).toBeTruthy();
    expect(screen.queryByLabelText('Nome do personagem')).toBeNull();
  });

  it('avisa quando não consegue salvar', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('sem espaço'));
    await abrirNoCelular();
    await tocar('checkbox', 'Filtro dos Sonhos, nível 100');
    await avancar(500);
    expect(await screen.findByText('Não consegui salvar neste aparelho.')).toBeTruthy();
  });
});
