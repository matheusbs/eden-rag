import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { lerElencoSalvo, type Elenco } from '../dominio/elenco';
import { idiomaDoAparelho, IDIOMAS, type Idioma } from '../idioma/idioma';

/** O nome antigo do app fica aqui de propósito: trocar a chave apagaria o que já está salvo. */
export const CHAVE = 'quadro-do-eden:v2';
/** De quando só existia um personagem. Só é lida, para trazer o que já estava preenchido. */
export const CHAVE_ANTIGA = 'quadro-do-eden:v1';

/** Lê o que está salvo. Dados ausentes ou corrompidos viram um elenco inicial válido. */
export async function carregarElenco(agora: number): Promise<Elenco> {
  const texto = (await AsyncStorage.getItem(CHAVE)) ?? (await AsyncStorage.getItem(CHAVE_ANTIGA));
  let salvo: unknown;
  try {
    salvo = texto ? JSON.parse(texto) : undefined;
  } catch {
    salvo = undefined;
  }
  return lerElencoSalvo(salvo, agora);
}

export async function salvarTexto(texto: string): Promise<void> {
  await AsyncStorage.setItem(CHAVE, texto);
}

/** Na Web, avisa quando outra aba do navegador salva, para uma não sobrescrever a outra. */
export function aoSalvarEmOutraAba(avisar: () => void): () => void {
  if (Platform.OS !== 'web') return () => {};
  const ouvir = (evento: StorageEvent) => {
    if (evento.key === CHAVE) avisar();
  };
  window.addEventListener('storage', ouvir);
  return () => window.removeEventListener('storage', ouvir);
}

const CHAVE_DO_IDIOMA = 'quadro-do-eden:idioma';

/** O escolhido ou, na primeira vez, o do aparelho. */
export async function carregarIdioma(): Promise<Idioma> {
  const salvo = await AsyncStorage.getItem(CHAVE_DO_IDIOMA).catch(() => null);
  return IDIOMAS.find(({ valor }) => valor === salvo)?.valor ?? idiomaDoAparelho();
}

/** Se não der para salvar, o idioma vale até fechar o app. */
export async function salvarIdioma(idioma: Idioma): Promise<void> {
  await AsyncStorage.setItem(CHAVE_DO_IDIOMA, idioma).catch(() => {});
}
