import { setStringAsync } from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { comandoDeNavegacao } from '../dominio/navegacao';
import { t } from '../idioma/idioma';
import { useCores } from './tema';
import { Texto } from './Texto';

const DURACAO_DO_AVISO = 2000;

/** Mostra o mapa e, ao tocar, copia o /navi para colar no chat do jogo. */
export function BotaoDeMapa({ posicao }: { posicao: string }) {
  const cores = useCores();
  const [aviso, definirAviso] = useState('');
  const comando = comandoDeNavegacao(posicao);

  useEffect(() => {
    if (!aviso) return;
    const espera = setTimeout(() => definirAviso(''), DURACAO_DO_AVISO);
    return () => clearTimeout(espera);
  }, [aviso]);

  if (!comando) {
    return (
      <Texto tamanho={13} suave>
        {posicao}
      </Texto>
    );
  }

  const copiar = async () => {
    try {
      const copiou = await setStringAsync(comando);
      definirAviso(copiou ? t('✓ /navi copiado') : t('Não consegui copiar'));
    } catch {
      definirAviso(t('Não consegui copiar'));
    }
  };

  return (
    <Pressable
      role="button"
      aria-label={t('Copiar {0}', comando)}
      hitSlop={6}
      onPress={copiar}
      style={({ pressed }) => [estilos.botao, pressed && estilos.pressionado]}
    >
      <Texto
        tamanho={13}
        forte={!!aviso}
        aria-live="polite"
        style={aviso ? { color: cores.acento } : [estilos.link, { color: cores.suave }]}
      >
        {aviso || posicao}
      </Texto>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  botao: { paddingVertical: 2 },
  pressionado: { opacity: 0.6 },
  link: { textDecorationLine: 'underline' },
});
