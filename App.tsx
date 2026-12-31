import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Quadro } from './src/componentes/Quadro';
import { carregarIdioma } from './src/estado/armazenamento';
import { definirIdioma, useIdioma } from './src/idioma/idioma';

export default function App() {
  const [carregadas, falha] = useFonts({
    Commissioner_400Regular: require('./assets/fontes/Commissioner_400Regular.ttf'),
    Commissioner_600SemiBold: require('./assets/fontes/Commissioner_600SemiBold.ttf'),
    Marcellus_400Regular: require('./assets/fontes/Marcellus_400Regular.ttf'),
  });
  const idioma = useIdioma();
  const [idiomaPronto, definirIdiomaPronto] = useState(false);
  useEffect(() => {
    void carregarIdioma().then((escolhido) => {
      definirIdioma(escolhido);
      definirIdiomaPronto(true);
    });
  }, []);
  useEffect(() => {
    // Leitores de tela e tradutores do navegador usam isto.
    if (Platform.OS === 'web') document.documentElement.lang = idioma === 'pt' ? 'pt-BR' : idioma;
  }, [idioma]);

  // Se as fontes falharem, o quadro abre com as do sistema.
  if (!idiomaPronto || (!carregadas && !falha)) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <Quadro />
    </SafeAreaProvider>
  );
}
