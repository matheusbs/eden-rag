import { Image, StyleSheet, useColorScheme } from 'react-native';

const MANHA = require('../../assets/fundo-manha.webp');
const NOITE = require('../../assets/fundo-noite.webp');

/** O que se vê através dos vidros. É só decoração, então os leitores de tela ignoram. */
export function Paisagem() {
  return (
    <Image
      source={useColorScheme() === 'dark' ? NOITE : MANHA}
      resizeMode="cover"
      aria-hidden
      style={estilos.paisagem}
    />
  );
}

const estilos = StyleSheet.create({
  paisagem: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
});
