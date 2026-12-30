import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { AppState } from 'react-native';

import {
  criarElenco,
  personagemAtivo,
  prepararParaSalvar,
  reduzirElenco,
  type AcaoDoElenco,
  type Elenco,
} from '../dominio/elenco';
import { criarEstadoInicial } from '../dominio/estado';
import { aoSalvarEmOutraAba, carregarElenco, salvarTexto } from './armazenamento';

const ESPERA_PARA_SALVAR = 300;
const INTERVALO_DO_TIQUE = 30_000;

export type Executar = (acao: AcaoDoElenco) => void;

type AcaoInterna = (AcaoDoElenco & { agora: number }) | { tipo: 'carregado'; elenco: Elenco };

function reduzirComCarga(elenco: Elenco, acao: AcaoInterna): Elenco {
  return acao.tipo === 'carregado' ? acao.elenco : reduzirElenco(elenco, acao);
}

const serializar = (elenco: Elenco) => JSON.stringify(prepararParaSalvar(elenco));

/** Quadro do personagem ativo, salvo no aparelho e atualizado com o passar do tempo. */
export function useQuadro() {
  const [agora, definirAgora] = useState(() => Date.now());
  const [elenco, despachar] = useReducer(reduzirComCarga, agora, (inicio) =>
    criarElenco(criarEstadoInicial(inicio)),
  );
  const [carregado, definirCarregado] = useState(false);
  const [falhaAoSalvar, definirFalhaAoSalvar] = useState(false);

  /** Comparar o texto evita que duas abas do navegador fiquem se respondendo sem parar. */
  const ultimoSalvo = useRef<string | null>(null);
  /** Se a leitura falhou, gravar apagaria dados que ainda podem estar lá. */
  const podeSalvar = useRef(false);
  const elencoAtual = useRef(elenco);
  useEffect(() => {
    elencoAtual.current = elenco;
  }, [elenco]);

  const carregar = useCallback(() => {
    const inicio = Date.now();
    carregarElenco(inicio)
      .then((salvo) => {
        // Se outra aba do navegador salvou, esta continua no personagem em que estava.
        const { ativo } = elencoAtual.current;
        const manterAtivo = podeSalvar.current && salvo.personagens.some(({ id }) => id === ativo);
        const novo = reduzirElenco(manterAtivo ? { ...salvo, ativo } : salvo, {
          tipo: 'tique',
          agora: inicio,
        });
        ultimoSalvo.current = serializar(novo);
        podeSalvar.current = true;
        despachar({ tipo: 'carregado', elenco: novo });
      })
      .catch(() => definirFalhaAoSalvar(true))
      .finally(() => definirCarregado(true));
  }, []);

  const salvarAgora = useCallback(async () => {
    if (!podeSalvar.current) return;
    const texto = serializar(elencoAtual.current);
    if (texto === ultimoSalvo.current) return;
    try {
      ultimoSalvo.current = texto;
      await salvarTexto(texto);
      definirFalhaAoSalvar(false);
    } catch {
      ultimoSalvo.current = null;
      definirFalhaAoSalvar(true);
    }
  }, []);

  useEffect(() => {
    carregar();
    return aoSalvarEmOutraAba(carregar);
  }, [carregar]);

  useEffect(() => {
    if (!carregado) return;
    const espera = setTimeout(() => void salvarAgora(), ESPERA_PARA_SALVAR);
    return () => clearTimeout(espera);
  }, [carregado, elenco, salvarAgora]);

  const executar: Executar = useCallback((acao) => {
    const horario = Date.now();
    definirAgora(horario);
    despachar({ ...acao, agora: horario });
  }, []);

  useEffect(() => {
    if (!carregado) return;
    const intervalo = setInterval(() => {
      executar({ tipo: 'tique' });
      // Só grava de fato se a última gravação falhou; senão o texto é o mesmo.
      void salvarAgora();
    }, INTERVALO_DO_TIQUE);
    const assinatura = AppState.addEventListener('change', (situacao) => {
      if (situacao === 'active') executar({ tipo: 'tique' });
      else void salvarAgora();
    });
    return () => {
      clearInterval(intervalo);
      assinatura.remove();
    };
  }, [carregado, executar, salvarAgora]);

  return { ...personagemAtivo(elenco).quadro, elenco, agora, carregado, falhaAoSalvar, executar };
}
