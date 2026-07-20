import { mesesComDados } from '../lib/store.js'
import { nomeMes } from '../lib/format.js'

// Confirmação antes de apagar qualquer coisa
export function Confirmar({ aberto, titulo, texto, onSim, onNao, textoSim = 'Apagar' }) {
  if (!aberto) return null
  return (
    <div className="overlay" onClick={onNao}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>{titulo}</h3>
        <p>{texto}</p>
        <div className="modal-botoes">
          <button className="btn btn-sec" onClick={onNao}>Cancelar</button>
          <button className="btn btn-perigo" onClick={onSim}>{textoSim}</button>
        </div>
      </div>
    </div>
  )
}

export function SeletorMes({ ym, setYm }) {
  const meses = mesesComDados()
  if (!meses.includes(ym)) meses.unshift(ym)
  return (
    <select value={ym} onChange={(e) => setYm(e.target.value)} aria-label="Mês">
      {meses.map((m) => (
        <option key={m} value={m}>{nomeMes(m)}</option>
      ))}
    </select>
  )
}

export function Vazio({ children }) {
  return <div className="vazio">{children}</div>
}
