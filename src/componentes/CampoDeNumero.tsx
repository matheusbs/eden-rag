import { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { useCores } from './tema';

const ESPERA_AO_DIGITAR = 500;

interface Props {
  descricao: string;
  valor: number;
  aoConfirmar: (valor: number) => void;
  dica: string;
  digitos: number;
  sobreMadeira?: boolean;
  /** Vazio não chama atenção com a borda dourada. */
  opcional?: boolean;
}

/** Confirma o número ao sair do campo, no Enter ou meio segundo depois da última tecla. */
export function CampoDeNumero({
  descricao,
  valor,
  aoConfirmar,
  dica,
  digitos,
  sobreMadeira = false,
  opcional = false,
}: Props) {
  const cores = useCores();
  /** Só existe enquanto a pessoa digita; fora disso o campo mostra o valor salvo. */
  const [rascunho, definirRascunho] = useState<string | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);

  const confirmar = (texto: string) => {
    clearTimeout(espera.current);
    // Sem apagar o rascunho, sair do campo desfaria mudanças vindas de fora, como o botão +1.
    definirRascunho(null);
    const numero = Number(texto);
    if (numero !== valor) aoConfirmar(numero);
  };

  return (
    <TextInput
      aria-label={descricao}
      value={rascunho ?? (valor ? String(valor) : '')}
      onChangeText={(texto) => {
        const soDigitos = texto.replace(/\D/g, '');
        definirRascunho(soDigitos);
        clearTimeout(espera.current);
        espera.current = setTimeout(() => confirmar(soDigitos), ESPERA_AO_DIGITAR);
      }}
      onBlur={() => {
        if (rascunho !== null) confirmar(rascunho);
      }}
      placeholder={dica}
      placeholderTextColor={sobreMadeira ? cores.suaveNaMadeira : cores.suave}
      keyboardType="number-pad"
      returnKeyType="done"
      maxLength={digitos}
      style={[
        estilos.campo,
        {
          color: sobreMadeira ? cores.textoNaMadeira : cores.texto,
          borderColor: sobreMadeira ? (valor || opcional ? cores.bordaNaMadeira : cores.ouro) : cores.linha,
        },
      ]}
    />
  );
}

const estilos = StyleSheet.create({
  campo: {
    width: 64,
    minHeight: 40,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderRadius: 8,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
});
