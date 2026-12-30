import type { PropsDoSeletor } from './Seletor';
import { useCores } from './tema';

export function Seletor<T extends string>({
  descricao,
  valor,
  opcoes,
  aoEscolher,
  sobreMadeira = false,
}: PropsDoSeletor<T>) {
  const cores = useCores();
  return (
    <select
      aria-label={descricao}
      value={valor}
      onChange={(evento) => aoEscolher(evento.target.value as T)}
      style={{
        minHeight: 40,
        minWidth: 0,
        maxWidth: 220,
        padding: '0 8px',
        borderRadius: 8,
        border: `1px solid ${sobreMadeira ? cores.bordaNaMadeira : cores.linha}`,
        background: sobreMadeira ? cores.madeira : cores.fundo,
        color: sobreMadeira ? cores.textoNaMadeira : cores.texto,
        fontFamily: 'system-ui, sans-serif',
        fontSize: 14,
        fontWeight: 700,
      }}
    >
      {opcoes.map((opcao) => (
        <option key={opcao.valor} value={opcao.valor}>
          {opcao.nome}
        </option>
      ))}
    </select>
  );
}
