import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { criarEstadoInicial } from '../dominio/estado';
import { criarQuadro, reduzir, type Acao, type Quadro } from '../dominio/redutor';
import type { Estado } from '../dominio/tipos';
import { aoSalvarEmOutraAba, carregarEstado, salvarEstado } from './armazenamento';

const ESPERA_PARA_SALVAR = 300;
const INTERVALO_DO_TIQUE = 30_000;

export type Executar = (acao: Acao) => void;

type AcaoInterna = (Acao & { agora: number }) | { tipo: 'carregado'; estado: Estado; agora: number };

function reduzirComCarga(quadro: Quadro, acao: AcaoInterna): Quadro {
  if (acao.tipo !== 'carregado') return reduzir(quadro, acao);
  return reduzir(criarQuadro(acao.estado), { tipo: 'tique', agora: acao.agora });
}

/** Estado do quadro, salvo no aparelho e atualizado com o passar do tempo. */
export function useQuadro() {
  const [agora, definirAgora] = useState(() => Date.now());
  const [quadro, despachar] = useReducer(reduzirComCarga, agora, (inicio) =>
    criarQuadro(criarEstadoInicial(inicio)),
  );
  const [carregado, definirCarregado] = useState(false);
  const [falhaAoSalvar, definirFalhaAoSalvar] = useState(false);
  const { estado } = quadro;

  const ultimoSalvo = useRef<Estado | null>(null);
  /** Se a leitura falhou, gravar apagaria dados que ainda podem estar lá. */
  const podeSalvar = useRef(false);
  const estadoAtual = useRef(estado);
  useEffect(() => {
    estadoAtual.current = estado;
  }, [estado]);

  const carregar = useCallback(() => {
    const inicio = Date.now();
    carregarEstado(inicio)
      .then((salvo) => {
        ultimoSalvo.current = salvo;
        podeSalvar.current = true;
        despachar({ tipo: 'carregado', estado: salvo, agora: inicio });
      })
      .catch(() => definirFalhaAoSalvar(true))
      .finally(() => definirCarregado(true));
  }, []);

  const salvarAgora = useCallback(async () => {
    const paraSalvar = estadoAtual.current;
    if (!podeSalvar.current || paraSalvar === ultimoSalvo.current) return;
    try {
      ultimoSalvo.current = paraSalvar;
      await salvarEstado(paraSalvar);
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
  }, [carregado, estado, salvarAgora]);

  const executar: Executar = useCallback((acao) => {
    const horario = Date.now();
    definirAgora(horario);
    despachar({ ...acao, agora: horario });
  }, []);

  useEffect(() => {
    if (!carregado) return;
    const intervalo = setInterval(() => executar({ tipo: 'tique' }), INTERVALO_DO_TIQUE);
    const assinatura = AppState.addEventListener('change', (situacao) => {
      if (situacao === 'active') executar({ tipo: 'tique' });
      else void salvarAgora();
    });
    return () => {
      clearInterval(intervalo);
      assinatura.remove();
    };
  }, [carregado, executar, salvarAgora]);

  return { ...quadro, agora, carregado, falhaAoSalvar, executar };
}
