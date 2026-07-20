import { useState } from 'react'
import { autenticar } from '../lib/store.js'

// Login por e-mail e senha (no Lovable: Supabase Auth).
// Sem botão de criar conta — as contas são criadas pelo painel do Supabase.
export default function Login({ onEntrar }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')

  function submit(e) {
    e.preventDefault()
    if (!email || !senha) {
      setErro('Preencha e-mail e senha para entrar.')
      return
    }
    const u = autenticar(email, senha)
    if (!u) {
      setErro('E-mail ou senha não confere. Confira e tente de novo.')
      return
    }
    onEntrar(u)
  }

  return (
    <div className="login">
      <div className="login-card">
        <div className="login-logo">
          <div className="marca">💜 Doce Encontro</div>
          <div className="sub">Brownies & brigadeiros — o caixa de vocês</div>
        </div>
        <form onSubmit={submit}>
          <div className="campo">
            <label>E-mail</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@doceencontro.com" autoComplete="username" />
          </div>
          <div className="campo">
            <label>Senha</label>
            <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="••••••••" autoComplete="current-password" />
          </div>
          {erro && <div className="aviso" style={{ marginBottom: 12 }}>{erro}</div>}
          <button className="btn" type="submit">Entrar</button>
        </form>
      </div>
    </div>
  )
}
