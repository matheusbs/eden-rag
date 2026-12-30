import type { PropsDoSeletor } from './Seletor';
import { FONTES, RAIO, useCores } from './tema';

export function Seletor<T extends string>({
  descricao,
  valor,
  opcoes,
  aoEscolher,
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
        borderRadius: RAIO,
        border: `1px solid ${cores.borda}`,
        background: cores.campo,
        color: cores.texto,
        fontFamily: FONTES.forte,
        fontSize: 14,
      }}
    >
      {opcoes.map((opcao) => (
        <option
          key={opcao.valor}
          value={opcao.valor}
          style={{ background: cores.opaco, color: cores.texto }}
        >
          {opcao.nome}
        </option>
      ))}
    </select>
  );
}
