import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Quadro } from './src/componentes/Quadro';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Quadro />
    </SafeAreaProvider>
  );
}
