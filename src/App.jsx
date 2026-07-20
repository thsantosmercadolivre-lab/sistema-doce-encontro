import { useState } from 'react'
import { useDb } from './lib/useDb.js'
import Login from './screens/Login.jsx'
import Painel from './screens/Painel.jsx'
import LancarDia from './screens/LancarDia.jsx'
import Compras from './screens/Compras.jsx'
import Producao from './screens/Producao.jsx'
import Relatorio from './screens/Relatorio.jsx'
import Ajustes from './screens/Ajustes.jsx'
import { hojeISO } from './lib/format.js'

const ABAS = [
  { id: 'painel', nome: 'Painel', ico: '🏠' },
  { id: 'lancar', nome: 'Lançar dia', ico: '➕' },
  { id: 'compras', nome: 'Compras', ico: '🧾' },
  { id: 'producao', nome: 'Produção', ico: '🍫' },
  { id: 'relatorio', nome: 'Relatório', ico: '📄' },
  { id: 'ajustes', nome: 'Ajustes', ico: '⚙️' },
]

export default function App() {
  useDb()
  const [usuario, setUsuario] = useState(() => {
    try { return JSON.parse(localStorage.getItem('doce_usuario') || 'null') } catch { return null }
  })
  const [aba, setAba] = useState('painel')
  // mês selecionado é global (padrão: mês atual)
  const [ym, setYm] = useState(hojeISO().slice(0, 7))

  function entrar(u) {
    localStorage.setItem('doce_usuario', JSON.stringify(u))
    setUsuario(u)
  }
  function sair() {
    localStorage.removeItem('doce_usuario')
    setUsuario(null)
  }

  if (!usuario) return <Login onEntrar={entrar} />

  const props = { ym, setYm, irPara: setAba, usuario, sair }

  return (
    <div className="app">
      <header className="topbar">
        <h1>Doce Encontro</h1>
        <span className="usuaria">Oi, {usuario.nome} 💜</span>
      </header>

      {aba === 'painel' && <Painel {...props} />}
      {aba === 'lancar' && <LancarDia {...props} />}
      {aba === 'compras' && <Compras {...props} />}
      {aba === 'producao' && <Producao {...props} />}
      {aba === 'relatorio' && <Relatorio {...props} />}
      {aba === 'ajustes' && <Ajustes {...props} />}

      <nav className="nav">
        {ABAS.map((a) => (
          <button key={a.id} className={aba === a.id ? 'ativo' : ''} onClick={() => setAba(a.id)}>
            <span className="ico">{a.ico}</span>
            {a.nome}
          </button>
        ))}
      </nav>
    </div>
  )
}
