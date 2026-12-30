import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Quadro } from './src/componentes/Quadro';

export default function App() {
  const [carregadas, falha] = useFonts({
    Commissioner_400Regular: require('./assets/fontes/Commissioner_400Regular.ttf'),
    Commissioner_600SemiBold: require('./assets/fontes/Commissioner_600SemiBold.ttf'),
    Marcellus_400Regular: require('./assets/fontes/Marcellus_400Regular.ttf'),
  });
  // Se as fontes falharem, o quadro abre com as do sistema.
  if (!carregadas && !falha) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <Quadro />
    </SafeAreaProvider>
  );
}
