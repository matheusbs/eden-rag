import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { lerEstadoSalvo } from '../dominio/estado';
import type { Estado } from '../dominio/tipos';

export const CHAVE = 'quadro-do-eden:v1';

/** Lê o que está salvo. Dados ausentes ou corrompidos viram um estado inicial válido. */
export async function carregarEstado(agora: number): Promise<Estado> {
  const texto = await AsyncStorage.getItem(CHAVE);
  let salvo: unknown;
  try {
    salvo = texto ? JSON.parse(texto) : undefined;
  } catch {
    salvo = undefined;
  }
  return lerEstadoSalvo(salvo, agora);
}

export async function salvarEstado(estado: Estado): Promise<void> {
  await AsyncStorage.setItem(CHAVE, JSON.stringify(estado));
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
